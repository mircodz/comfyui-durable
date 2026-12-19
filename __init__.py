import asyncio
import hashlib
import json
import logging
import os
import sqlite3
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import av
from aiohttp import web
from PIL import Image, ImageOps

import folder_paths
from server import PromptServer

from . import durable_queue  # noqa: F401

WEB_DIRECTORY = "./web"
NODE_CLASS_MAPPINGS = {}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
VIDEO_EXTS = {".mp4", ".webm", ".mov", ".mkv"}
ASSET_EXTS = (".safetensors", ".ckpt", ".pt", ".pth", ".bin", ".gguf", ".sft")
MODEL_KEYS = {"ckpt_name", "unet_name", "diffusion_model", "model_name"}
NON_MODEL_CLASSES = ("upscale", "vae", "clip", "controlnet", "lora", "ipadapter", "stylemodel")
RESCAN_INTERVAL = 30
SCAN_BATCH = 200
THUMB_SIZES = (128, 256, 512)

db_path = os.path.join(folder_paths.get_user_directory(), "comfy_durable.db")
thumb_dir = os.path.join(folder_paths.get_user_directory(), "image_browser_thumbs")
thumb_pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="image_browser_thumbs")
db_lock = threading.Lock()
scan_wanted = threading.Event()


def connect():
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS files (
            path TEXT PRIMARY KEY,
            mtime REAL,
            size INTEGER,
            kind TEXT,
            prompt TEXT,
            workflow TEXT,
            run_hash TEXT,
            prompt_hash TEXT
        );
        CREATE INDEX IF NOT EXISTS files_mtime ON files(mtime);
        CREATE TABLE IF NOT EXISTS favorites (path TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS file_assets (
            path TEXT NOT NULL,
            kind TEXT NOT NULL,
            name TEXT NOT NULL,
            PRIMARY KEY (path, kind, name)
        );
        CREATE INDEX IF NOT EXISTS file_assets_kind_name ON file_assets(kind, name);
    """)
    cols = {row[1] for row in conn.execute("PRAGMA table_info(files)")}
    if "run_hash" not in cols:
        conn.execute("ALTER TABLE files ADD COLUMN run_hash TEXT")
    if "prompt_hash" not in cols:
        conn.execute("ALTER TABLE files ADD COLUMN prompt_hash TEXT")
    conn.execute("CREATE INDEX IF NOT EXISTS files_run_hash ON files(run_hash)")
    conn.execute("CREATE INDEX IF NOT EXISTS files_prompt_hash ON files(prompt_hash)")

    # v2 adds run_hash, prompt_hash, and model/lora extraction
    if conn.execute("PRAGMA user_version").fetchone()[0] < 2:
        conn.execute("DELETE FROM files")
        conn.execute("DELETE FROM file_assets")
        conn.execute("PRAGMA user_version = 2")
        conn.commit()
    return conn


os.makedirs(thumb_dir, exist_ok=True)
db = connect()


def read_metadata(full_path, kind):
    if kind == "video":
        with av.open(full_path) as container:
            tags = container.metadata
            return tags.get("prompt"), tags.get("workflow")

    with Image.open(full_path) as img:
        info = img.info
        prompt, workflow = info.get("prompt"), info.get("workflow")
        if prompt is None and workflow is None:
            # SaveAnimatedWEBP stores "prompt:{...}" / "workflow:{...}" in EXIF tags
            for value in img.getexif().values():
                if isinstance(value, str):
                    key, _, data = value.partition(":")
                    if key == "prompt":
                        prompt = data
                    elif key == "workflow":
                        workflow = data
        return prompt, workflow


def parse_prompt(prompt):
    """Extract searchable text, dedup hashes, and model/LoRA names from the API prompt graph."""
    try:
        graph = json.loads(prompt)
    except (TypeError, ValueError):
        return "", None, None, []

    if not isinstance(graph, dict):
        return "", None, None, []

    texts = []
    cleaned = {}
    assets = set()

    for node_id, node in graph.items():
        if not isinstance(node, dict):
            continue
        cls = str(node.get("class_type", ""))
        cls_low = cls.lower()
        inputs = node.get("inputs", {})
        if not isinstance(inputs, dict):
            continue

        clean_inputs = {}
        for k, v in inputs.items():
            k_low = k.lower()
            if "seed" not in k_low and k_low not in ("filename_prefix", "control_after_generate"):
                clean_inputs[k] = v

            if isinstance(v, str):
                stripped = v.strip()
                if stripped and any(c in stripped for c in " ,\n"):
                    texts.append(v)

                if stripped and stripped.lower() != "none":
                    norm = stripped.replace("\\", "/")
                    low = norm.lower()
                    if "lora" in k_low or ("lora" in cls_low and low.endswith(ASSET_EXTS)):
                        assets.add(("lora", norm))
                    elif (
                        (k_low in MODEL_KEYS and not any(x in cls_low for x in NON_MODEL_CLASSES))
                        or (("checkpoint" in cls_low or "unet" in cls_low or "diffusionmodel" in cls_low) and low.endswith(ASSET_EXTS))
                    ):
                        assets.add(("model", norm))
            elif isinstance(v, dict) and v.get("on", True) and isinstance(v.get("lora"), str):
                # Support dict-based LoRA entries such as rgthree Power Lora Loader
                lora = v["lora"].strip().replace("\\", "/")
                if lora and lora.lower() != "none":
                    assets.add(("lora", lora))

        cleaned[str(node_id)] = {"class_type": cls, "inputs": clean_inputs}

    text = "\n".join(texts)
    norm_text = " ".join(text.split()).lower()
    prompt_hash = hashlib.sha256(norm_text.encode()).hexdigest()[:16] if norm_text else None
    run_hash = hashlib.sha256(json.dumps(cleaned, sort_keys=True, separators=(",", ":")).encode()).hexdigest()[:16] if cleaned else None
    return text, run_hash, prompt_hash, sorted(assets)


def thumb_path(rel, mtime, size, px):
    key = hashlib.sha1(f"{rel}:{mtime}:{size}".encode()).hexdigest()
    return os.path.join(thumb_dir, f"{key}_{px}.webp")


def remove_thumbs(rel, mtime, size):
    for px in THUMB_SIZES:
        try:
            os.remove(thumb_path(rel, mtime, size, px))
        except FileNotFoundError:
            pass


def make_thumb(full, kind, px, dest):
    if kind == "video":
        with av.open(full) as container:
            img = next(container.decode(video=0)).to_image()
    else:
        with Image.open(full) as src:
            img = ImageOps.exif_transpose(src)
            img.load()

    img.thumbnail((px, px))
    tmp = f"{dest}.{threading.get_ident()}.tmp"
    img.convert("RGBA" if "A" in img.getbands() else "RGB").save(tmp, "WEBP", quality=80)
    os.replace(tmp, dest)


def notify_updated():
    PromptServer.instance.send_sync("image-browser-updated", {})


def scan():
    root = folder_paths.get_output_directory()
    seen = {}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for name in filenames:
            ext = os.path.splitext(name)[1].lower()
            if ext in IMAGE_EXTS or ext in VIDEO_EXTS:
                full = os.path.join(dirpath, name)
                try:
                    st = os.stat(full)
                except OSError:
                    continue
                seen[os.path.relpath(full, root).replace(os.sep, "/")] = (st.st_mtime, st.st_size, "video" if ext in VIDEO_EXTS else "image")

    with db_lock:
        known = {row[0]: (row[1], row[2]) for row in db.execute("SELECT path, mtime, size FROM files")}

    removed = [p for p in known if p not in seen]
    for p, (mtime, size) in known.items():
        if seen.get(p, (None, None))[:2] != (mtime, size):
            remove_thumbs(p, mtime, size)

    changed = [(rel, *info) for rel, info in seen.items() if known.get(rel) != info[:2]]
    if not removed and not changed:
        return

    with db_lock:
        db.executemany("DELETE FROM files WHERE path = ?", [(p,) for p in removed])
        db.executemany("DELETE FROM file_assets WHERE path = ?", [(p,) for p in removed])
        db.commit()

    if changed:
        logging.info(f"comfy-durable: indexing {len(changed)} output file(s)")

    last_notify = time.monotonic()
    for start in range(0, len(changed), SCAN_BATCH):
        rows = []
        asset_rows = []
        batch_paths = []
        for rel, mtime, size, kind in changed[start:start + SCAN_BATCH]:
            try:
                prompt, workflow = read_metadata(os.path.join(root, rel), kind)
                text, run_hash, prompt_hash, assets = parse_prompt(prompt)
            except Exception as e:
                logging.debug(f"comfy-durable: could not read metadata of {rel}: {e}")
                workflow = None
                text, run_hash, prompt_hash, assets = "", None, None, []
            rows.append((rel, mtime, size, kind, text, workflow, run_hash, prompt_hash))
            batch_paths.append((rel,))
            for asset_kind, asset_name in assets:
                asset_rows.append((rel, asset_kind, asset_name))

        with db_lock:
            db.executemany("INSERT OR REPLACE INTO files VALUES (?, ?, ?, ?, ?, ?, ?, ?)", rows)
            db.executemany("DELETE FROM file_assets WHERE path = ?", batch_paths)
            if asset_rows:
                db.executemany("INSERT OR IGNORE INTO file_assets VALUES (?, ?, ?)", asset_rows)
            db.commit()

        if time.monotonic() - last_notify > 5:
            notify_updated()
            last_notify = time.monotonic()

    notify_updated()


def scanner():
    while True:
        try:
            scan()
        except Exception:
            logging.exception("comfy-durable: output scan failed")
        scan_wanted.wait(RESCAN_INTERVAL)
        scan_wanted.clear()


def resolve(rel):
    root = os.path.abspath(folder_paths.get_output_directory())
    full = os.path.abspath(os.path.join(root, rel))
    if os.path.commonpath([root, full]) != root:
        raise web.HTTPForbidden()
    return full


routes = PromptServer.instance.routes


def query(sql, args):
    with db_lock:
        rows = db.execute(sql, args).fetchall()
        db.commit()
        return rows


def filters(params):
    where, args = [], []
    if params.get("kind") in ("image", "video"):
        where.append("kind = ?")
        args.append(params["kind"])
    if params.get("fav") == "1":
        where.append("path IN (SELECT path FROM favorites)")
    if params.get("model"):
        where.append("path IN (SELECT path FROM file_assets WHERE kind = 'model' AND name = ?)")
        args.append(params["model"])

    loras = params.getall("lora", []) if hasattr(params, "getall") else ([params["lora"]] if params.get("lora") else [])
    for lora in loras:
        if lora:
            where.append("path IN (SELECT path FROM file_assets WHERE kind = 'lora' AND name = ?)")
            args.append(lora)

    group = params.get("group")
    group_id = params.get("group_id")
    if group in ("run", "prompt") and group_id:
        col = "run_hash" if group == "run" else "prompt_hash"
        where.append(f"{col} = ?")
        args.append(group_id)

    columns = ("path", "prompt", "workflow") if params.get("scope") == "workflow" else ("path", "prompt")
    for term in params.get("q", "").split():
        term = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        where.append("(" + " OR ".join(f"{c} LIKE ? ESCAPE '\\'" for c in columns) + ")")
        args += [f"%{term}%"] * len(columns)

    return where, args


@routes.get("/image-browser/index")
async def file_index(request):
    scan_wanted.set()
    where, args = filters(request.query)
    where_sql = (" WHERE " + " AND ".join(where)) if where else ""

    group = request.query.get("group")
    group_id = request.query.get("group_id")
    if group in ("run", "prompt") and not group_id:
        col = "run_hash" if group == "run" else "prompt_hash"
        sql = f"""
            WITH filtered AS (
                SELECT path, mtime, kind,
                       path IN (SELECT path FROM favorites) AS fav,
                       {col} AS ghash,
                       COALESCE({col}, path) AS gkey
                FROM files{where_sql}
            ),
            ranked AS (
                SELECT path, mtime, kind, fav, ghash,
                       COUNT(*) OVER (PARTITION BY gkey) AS gcount,
                       MAX(mtime) OVER (PARTITION BY gkey) AS g_mtime,
                       ROW_NUMBER() OVER (PARTITION BY gkey ORDER BY fav DESC, mtime DESC, path DESC) AS rn
                FROM filtered
            )
            SELECT path, mtime, kind,
                   strftime('%Y-%m-%d', g_mtime, 'unixepoch', 'localtime'),
                   fav, gcount, ghash
            FROM ranked
            WHERE rn = 1
            ORDER BY g_mtime DESC, path DESC
        """
    else:
        sql = (
            "SELECT path, mtime, kind, strftime('%Y-%m-%d', mtime, 'unixepoch', 'localtime'), "
            "path IN (SELECT path FROM favorites), 1, NULL FROM files"
            + where_sql
            + " ORDER BY mtime DESC, path DESC"
        )

    rows = await asyncio.to_thread(query, sql, args)
    return web.json_response(rows)


@routes.get("/image-browser/assets")
async def list_assets(request):
    model = request.query.get("model", "")

    def fetch():
        with db_lock:
            models = db.execute(
                "SELECT name, COUNT(*) FROM file_assets WHERE kind = 'model' GROUP BY name ORDER BY COUNT(*) DESC, name ASC"
            ).fetchall()
            if model:
                loras = db.execute(
                    """
                    SELECT name, COUNT(*) FROM file_assets
                    WHERE kind = 'lora'
                      AND path IN (SELECT path FROM file_assets WHERE kind = 'model' AND name = ?)
                    GROUP BY name
                    ORDER BY COUNT(*) DESC, name ASC
                    """,
                    (model,),
                ).fetchall()
            else:
                loras = db.execute(
                    "SELECT name, COUNT(*) FROM file_assets WHERE kind = 'lora' GROUP BY name ORDER BY COUNT(*) DESC, name ASC"
                ).fetchall()
            return {"models": models, "loras": loras}

    return web.json_response(await asyncio.to_thread(fetch))


@routes.get("/image-browser/prompt")
async def get_prompt(request):
    rel = request.query["path"]

    def fetch():
        with db_lock:
            rows = db.execute("SELECT prompt FROM files WHERE path = ?", (rel,)).fetchall()
            if not rows:
                return None
            assets = db.execute("SELECT kind, name FROM file_assets WHERE path = ? ORDER BY name ASC", (rel,)).fetchall()
            return rows[0][0] or "", assets

    result = await asyncio.to_thread(fetch)
    if result is None:
        raise web.HTTPNotFound()
    prompt_str, assets = result
    models = [name for kind, name in assets if kind == "model"]
    loras = [name for kind, name in assets if kind == "lora"]
    return web.json_response({"prompt": prompt_str, "models": models, "loras": loras})


@routes.get("/image-browser/workflow")
async def get_workflow(request):
    rows = await asyncio.to_thread(query, "SELECT workflow FROM files WHERE path = ?", (request.query["path"],))
    if not rows or rows[0][0] is None:
        raise web.HTTPNotFound()
    return web.Response(text=rows[0][0], content_type="application/json")


@routes.get("/image-browser/thumb")
async def get_thumb(request):
    rel = request.query["path"]
    px = int(request.query.get("size", 256))
    if px not in THUMB_SIZES:
        raise web.HTTPBadRequest()

    rows = await asyncio.to_thread(query, "SELECT mtime, size, kind FROM files WHERE path = ?", (rel,))
    if not rows:
        raise web.HTTPNotFound()
    row = rows[0]

    dest = thumb_path(rel, row[0], row[1], px)
    if not os.path.exists(dest):
        try:
            await asyncio.get_running_loop().run_in_executor(thumb_pool, make_thumb, resolve(rel), row[2], px, dest)
        except Exception as e:
            logging.debug(f"comfy-durable: could not make thumbnail of {rel}: {e}")
            raise web.HTTPNotFound()

    return web.FileResponse(dest, headers={"Cache-Control": "public, max-age=31536000, immutable"})


@routes.post("/image-browser/delete")
async def delete_files(request):
    paths = (await request.json())["paths"]
    for rel in paths:
        full = resolve(rel)
        if os.path.isfile(full):
            os.remove(full)
    placeholders = ", ".join("?" * len(paths))
    await asyncio.to_thread(query, f"DELETE FROM files WHERE path IN ({placeholders})", paths)
    await asyncio.to_thread(query, f"DELETE FROM file_assets WHERE path IN ({placeholders})", paths)
    await asyncio.to_thread(query, f"DELETE FROM favorites WHERE path IN ({placeholders})", paths)
    scan_wanted.set()
    return web.json_response({"deleted": len(paths)})


@routes.post("/image-browser/favorite")
async def set_favorite(request):
    body = await request.json()
    sql = "INSERT OR IGNORE INTO favorites VALUES (?)" if body["favorite"] else "DELETE FROM favorites WHERE path = ?"
    await asyncio.to_thread(query, sql, (body["path"],))
    return web.json_response({"favorite": bool(body["favorite"])})


threading.Thread(target=scanner, daemon=True, name="comfy-durable-scanner").start()
