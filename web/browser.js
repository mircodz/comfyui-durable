import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const HEADER = 34;
const GAP = 4;
const PAD = 6;
const OVERSCAN = 800;

const css = `
.ib-root { display: flex; flex-direction: column; height: 100%; overflow: hidden; font-size: 13px; color: var(--base-foreground); background: var(--interface-panel-surface); }
.ib-bar { flex: none; display: flex; flex-direction: column; gap: 8px; padding: 12px; border-bottom: 1px solid var(--interface-stroke); }
.ib-row { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
.ib-search { position: relative; flex: 1; }
.ib-search > [class*=icon-] { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted-foreground); pointer-events: none; }
.ib-search input { width: 100%; height: 32px; padding: 0 10px 0 32px; border: 1px solid transparent; border-radius: 8px; outline: none; font: inherit; color: inherit; background: var(--secondary-background); }
.ib-search input:focus { border-color: var(--border-default); }
.ib-btn { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: none; border-radius: 8px; font: inherit; font-size: 12px; cursor: pointer; color: inherit; background: var(--secondary-background); }
.ib-btn:hover { background: var(--secondary-background-hover); }
.ib-btn.ghost { background: transparent; color: var(--muted-foreground); }
.ib-btn.ghost:hover { background: var(--secondary-background-hover); color: var(--base-foreground); }
.ib-btn.active { background: var(--primary-background); color: #fff; }
.ib-btn.danger { background: var(--destructive); color: #fff; }
.ib-count { margin-left: auto; color: var(--muted-foreground); font-size: 12px; }
.ib-size { display: flex; align-items: center; gap: 6px; color: var(--muted-foreground); }
.ib-size input { width: 90px; accent-color: var(--primary-background); }
.ib-body { position: relative; flex: 1; min-height: 0; display: flex; }
.ib-scroll { position: relative; flex: 1; min-width: 0; overflow-y: auto; overflow-x: hidden; contain: layout paint; scrollbar-width: none; }
.ib-scroll::-webkit-scrollbar { display: none; }
.ib-spacer { position: relative; width: 100%; }
.ib-day { position: absolute; left: ${PAD}px; right: ${PAD}px; height: ${HEADER}px; display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
.ib-day span { font-weight: 400; color: var(--muted-foreground); }
.ib-sticky { top: 0; left: 0; right: 16px; padding: 0 ${PAD}px; z-index: 1; pointer-events: none; background: var(--interface-panel-surface); }
.ib-cell { position: absolute; border-radius: 8px; overflow: hidden; cursor: pointer; background: var(--secondary-background); }
.ib-cell img, .ib-cell video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.ib-cell:hover, .ib-cell.menu-open { outline: 2px solid var(--primary-background); outline-offset: -2px; }
.ib-rail { position: relative; width: 16px; flex: none; cursor: pointer; touch-action: none; color: var(--muted-foreground); }
.ib-rail canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.ib-bubble { position: absolute; right: 22px; z-index: 2; transform: translateY(-50%); padding: 4px 8px; border-radius: 6px; white-space: nowrap; pointer-events: none; font-size: 12px; color: var(--base-foreground); background: var(--interface-panel-surface); border: 1px solid var(--border-default); box-shadow: var(--shadow-md); }
.ib-menu { position: fixed; z-index: 10001; min-width: 220px; padding: 4px; border-radius: 8px; font-size: 13px; background: var(--interface-panel-surface); border: 1px solid var(--border-default); color: var(--base-foreground); box-shadow: var(--shadow-lg); }
.ib-menu-item { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 6px; cursor: pointer; white-space: nowrap; }
.ib-menu-item:hover { background: var(--secondary-background-hover); }
.ib-menu-item.danger { color: var(--destructive); }
.ib-menu-sep { height: 1px; margin: 4px 2px; background: var(--border-default); }
.ib-badge { position: absolute; left: 4px; top: 4px; font-size: 10px; padding: 1px 5px; border-radius: 4px; background: #000a; color: #fff; pointer-events: none; }
.ib-fav { position: absolute; right: 4px; top: 4px; width: 16px; height: 16px; color: var(--color-brand-yellow, #fd0); filter: drop-shadow(0 0 2px #000); pointer-events: none; }
.ib-empty { padding: 20px; color: var(--muted-foreground); text-align: center; }
.ib-lightbox { position: fixed; inset: 0; z-index: 10000; background: #000e; display: flex; flex-direction: column; color: #eee; }
.ib-stage { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; position: relative; }
.ib-stage img, .ib-stage video { max-width: 96vw; max-height: 100%; object-fit: contain; }
.ib-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; margin: 0 12px; cursor: pointer; opacity: .6; }
.ib-nav:hover { opacity: 1; }
.ib-info { padding: 10px 16px; display: flex; gap: 12px; align-items: flex-start; color: var(--base-foreground); background: var(--interface-panel-surface); }
.ib-prompt { flex: 1; max-height: 110px; overflow-y: auto; white-space: pre-wrap; font-size: 12px; opacity: .85; }
.ib-actions { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; max-width: 55%; }
`;

function fileUrl(path) {
    const i = path.lastIndexOf("/");
    const params = new URLSearchParams({ filename: path.slice(i + 1), subfolder: i < 0 ? "" : path.slice(0, i), type: "output" });
    return api.apiURL(`/view?${params}`);
}

function thumbSize(tilePx) {
    const want = tilePx * window.devicePixelRatio;
    return [128, 256, 512].find((s) => s >= want) ?? 512;
}

function thumbUrl(file, size) {
    const params = new URLSearchParams({ path: file.path, size, v: file.mtime });
    return api.apiURL(`/image-browser/thumb?${params}`);
}

function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
}

function dayKey(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayLabel(key) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

    if (key === dayKey(today)) return "Today";
    if (key === dayKey(yesterday)) return "Yesterday";

    const year = y === today.getFullYear() ? undefined : "numeric";
    return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year });
}

function fullMedia(file) {
    if (file.kind === "image") {
        return el("img", { src: fileUrl(file.path), draggable: false });
    }
    return el("video", { src: fileUrl(file.path), controls: true, autoplay: true, loop: true, playsInline: true });
}

function hoverPlay(cell, file) {
    let video;

    cell.addEventListener("mouseenter", () => {
        video = el("video", { src: fileUrl(file.path), muted: true, loop: true, playsInline: true, autoplay: true });
        cell.append(video);
    });

    cell.addEventListener("mouseleave", () => {
        video?.removeAttribute("src");
        video?.load();
        video?.remove();
        video = null;
    });
}

async function fetchPrompt(file) {
    const res = await api.fetchApi(`/image-browser/prompt?path=${encodeURIComponent(file.path)}`);
    return res.ok ? (await res.json()).prompt : "";
}

async function copyPrompt(file) {
    await navigator.clipboard.writeText(await fetchPrompt(file));
}

async function loadWorkflow(file) {
    const res = await api.fetchApi(`/image-browser/workflow?path=${encodeURIComponent(file.path)}`);
    if (!res.ok) {
        app.extensionManager.toast.add({ severity: "warn", summary: "No workflow embedded in this file", life: 3000 });
        return false;
    }
    await app.loadGraphData(await res.json(), true, true, file.path.split("/").pop());
    return true;
}

async function saveFavorite(file, favorite) {
    await api.fetchApi("/image-browser/favorite", { method: "POST", body: JSON.stringify({ path: file.path, favorite }) });
}

async function deleteFiles(paths) {
    await api.fetchApi("/image-browser/delete", { method: "POST", body: JSON.stringify({ paths }) });
}

function addLoaderNode(file) {
    const [type, widgetName] = file.kind === "video" ? ["LoadVideo", "file"] : ["LoadImage", "image"];
    const node = LiteGraph.createNode(type);
    const canvas = app.canvas;
    const [x, y] = canvas.ds.convertCanvasToOffset([canvas.canvas.clientWidth / 2, canvas.canvas.clientHeight / 2]);
    node.pos = [x - node.size[0] / 2, y - node.size[1] / 2];
    canvas.graph.add(node);

    const value = `${file.path} [output]`;
    const widget = node.widgets.find((w) => w.name === widgetName);
    widget.value = value;
    widget.callback?.(value);
    canvas.graph.setDirtyCanvas(true, true);
}

function download(file) {
    el("a", { href: fileUrl(file.path), download: file.path.split("/").pop() }).click();
}

function icon(name) {
    return el("i", { className: `icon-[lucide--${name}]` });
}

function button(label, iconName, onclick, variant = "") {
    const b = el("button", { className: `ib-btn ${variant}`, onclick, type: "button" });
    if (iconName) b.append(icon(iconName));
    b.append(label);
    return b;
}

function toggle(label, active, onclick) {
    const b = button(label, null, () => onclick(b), "ghost");
    setToggle(b, active);
    return b;
}

function setToggle(b, active) {
    b.classList.toggle("ghost", !active);
    b.classList.toggle("active", active);
}

function showMenu(event, entries, onClose) {
    document.querySelector(".ib-menu")?.remove();
    const menu = el("div", { className: "ib-menu" });

    for (const entry of entries) {
        if (!entry) {
            menu.append(el("div", { className: "ib-menu-sep" }));
            continue;
        }
        const [label, iconName, action, danger] = entry;
        const row = el("div", { className: "ib-menu-item" + (danger ? " danger" : "") }, icon(iconName), label);
        row.onclick = () => {
            close();
            action();
        };
        menu.append(row);
    }

    function close() {
        menu.remove();
        document.removeEventListener("pointerdown", outside, true);
        onClose();
    }

    function outside(e) {
        if (!menu.contains(e.target)) close();
    }

    document.body.append(menu);
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = Math.min(event.clientX, innerWidth - width - 4) + "px";
    menu.style.top = Math.min(event.clientY, innerHeight - height - 4) + "px";
    document.addEventListener("pointerdown", outside, true);
}

function createBrowser(root) {
    const state = { q: "", scope: "prompt", kind: "", fav: false, files: [], rows: [], days: [], tile: 110, thumb: 128, token: 0, currentDay: null, hoverDay: -1, colors: null };
    const tiles = new Map();
    const headers = new Map();

    const search = el("input", { type: "search", placeholder: "Search prompts…" });
    const spacer = el("div", { className: "ib-spacer" });
    const scroller = el("div", { className: "ib-scroll" }, spacer);
    const sticky = el("div", { className: "ib-day ib-sticky" });
    const count = el("span", { className: "ib-count" });
    const canvas = el("canvas");
    const rail = el("div", { className: "ib-rail", title: "Jump to a day" }, canvas);
    const bubble = el("div", { className: "ib-bubble" });
    bubble.hidden = true;
    sticky.hidden = true;

    const kindToggles = [["All", ""], ["Images", "image"], ["Videos", "video"]].map(([label, kind]) =>
        toggle(label, kind === "", (b) => {
            kindToggles.forEach((k) => setToggle(k, k === b));
            state.kind = kind;
            loadIndex(false);
        })
    );

    const favToggle = toggle("Favorites", false, (b) => {
        state.fav = !state.fav;
        setToggle(b, state.fav);
        loadIndex(false);
    });
    favToggle.prepend(icon("star"));

    const scopeToggle = toggle("Whole workflow", false, (b) => {
        state.scope = state.scope === "prompt" ? "workflow" : "prompt";
        setToggle(b, state.scope === "workflow");
        search.placeholder = state.scope === "prompt" ? "Search prompts…" : "Grep the full workflow JSON…";
        if (state.q) loadIndex(false);
    });
    scopeToggle.title = "Also search node types, model names and settings in the embedded workflow";

    const size = el("input", { type: "range", min: 60, max: 400, value: localStorage.getItem("ib.size") || 110, title: "Thumbnail size" });
    size.oninput = () => {
        localStorage.setItem("ib.size", size.value);
        scheduleLayout();
    };

    root.style.height = "100%";
    root.append(
        el("style", { textContent: css }),
        el("div", { className: "ib-root" },
            el("div", { className: "ib-bar" },
                el("div", { className: "ib-row" }, el("span", { className: "ib-search" }, icon("search"), search)),
                el("div", { className: "ib-row" }, ...kindToggles, favToggle, scopeToggle),
                el("div", { className: "ib-row" }, el("label", { className: "ib-size" }, icon("layout-grid"), size), count)
            ),
            el("div", { className: "ib-body" }, scroller, sticky, rail, bubble)
        )
    );

    function rowBottom(row) {
        return row.top + (row.day ? HEADER : state.tile + GAP);
    }

    function rowAt(y) {
        const rows = state.rows;
        let lo = 0;
        let hi = rows.length;

        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (rowBottom(rows[mid]) <= y) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    function layout() {
        const width = scroller.clientWidth - PAD * 2;
        const cols = Math.max(1, Math.floor((width + GAP) / (Number(size.value) + GAP)));
        state.tile = Math.max(1, (width - GAP * (cols - 1)) / cols);
        state.thumb = thumbSize(state.tile);

        const files = state.files;
        const rows = [];
        const days = [];
        let top = 0;
        let i = 0;

        while (i < files.length) {
            const day = files[i].day;
            let end = i;
            while (end < files.length && files[end].day === day) end++;

            days.push({ key: day, count: end - i, top });
            rows.push({ top, day, count: end - i });
            top += HEADER;

            for (let start = i; start < end; start += cols) {
                rows.push({ top, start, end: Math.min(start + cols, end) });
                top += state.tile + GAP;
            }
            i = end;
        }

        state.rows = rows;
        state.days = days;
        spacer.style.height = top + PAD + "px";

        for (const tile of tiles.values()) tile.remove();
        for (const header of headers.values()) header.remove();
        tiles.clear();
        headers.clear();

        spacer.querySelector(".ib-empty")?.remove();
        if (!files.length) {
            spacer.append(el("div", { className: "ib-empty", textContent: state.q ? "No matches" : "No outputs yet" }));
        }

        state.currentDay = null;
        render();
        resizeRail();
    }

    let layoutFrame;
    function scheduleLayout() {
        cancelAnimationFrame(layoutFrame);
        layoutFrame = requestAnimationFrame(() => {
            const anchor = anchorFile();
            layout();
            restoreAnchor(anchor);
        });
    }

    function render() {
        const top = scroller.scrollTop;
        const last = top + Math.min(scroller.clientHeight, window.innerHeight) + OVERSCAN;
        const rows = state.rows;
        const keepTiles = new Set();
        const keepHeaders = new Set();

        for (let r = rowAt(top - OVERSCAN); r < rows.length && rows[r].top < last; r++) {
            const row = rows[r];

            if (row.day) {
                keepHeaders.add(row.day);
                if (!headers.has(row.day)) {
                    const header = el("div", { className: "ib-day" }, dayLabel(row.day), el("span", { textContent: row.count }));
                    header.style.top = row.top + "px";
                    headers.set(row.day, header);
                    spacer.append(header);
                }
                continue;
            }

            for (let i = row.start; i < row.end; i++) {
                const file = state.files[i];
                keepTiles.add(file.path);
                if (tiles.has(file.path)) continue;

                const tile = cell(file);
                const left = PAD + (i - row.start) * (state.tile + GAP);
                tile.style.cssText = `left:${left}px;top:${row.top}px;width:${state.tile}px;height:${state.tile}px`;
                tiles.set(file.path, tile);
                spacer.append(tile);
            }
        }

        for (const [path, tile] of tiles) {
            if (!keepTiles.has(path)) {
                tile.remove();
                tiles.delete(path);
            }
        }

        for (const [day, header] of headers) {
            if (!keepHeaders.has(day)) {
                header.remove();
                headers.delete(day);
            }
        }

        updateCurrentDay(top);
    }

    function updateCurrentDay(top) {
        const days = state.days;
        let current = null;
        let lo = 0;
        let hi = days.length - 1;

        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (days[mid].top <= top) {
                current = days[mid];
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }

        sticky.hidden = !current || top <= 0;
        if (current?.key === state.currentDay) return;

        state.currentDay = current?.key ?? null;
        if (current) sticky.replaceChildren(dayLabel(current.key), el("span", { textContent: current.count }));
        drawRail();
    }

    function anchorFile() {
        if (scroller.scrollTop < 10) return null;

        let r = rowAt(scroller.scrollTop);
        if (state.rows[r]?.day) r++;
        const row = state.rows[r];
        if (!row) return null;

        return { path: state.files[row.start].path, offset: scroller.scrollTop - row.top };
    }

    function restoreAnchor(anchor) {
        if (!anchor) return;
        const index = state.files.findIndex((f) => f.path === anchor.path);
        if (index < 0) return;

        const row = state.rows.find((r) => !r.day && r.start <= index && index < r.end);
        scroller.scrollTop = row.top + anchor.offset;
        render();
    }

    async function loadIndex(keepPosition) {
        const token = ++state.token;
        const params = new URLSearchParams({ q: state.q, scope: state.scope, kind: state.kind, fav: state.fav ? "1" : "" });
        const rows = await (await api.fetchApi(`/image-browser/index?${params}`)).json();
        if (token !== state.token) return;

        const anchor = keepPosition && anchorFile();
        state.files = rows.map(([path, mtime, kind, day, fav]) => ({ path, mtime, kind, day, fav: !!fav }));
        count.textContent = `${state.files.length} files`;
        if (!keepPosition) scroller.scrollTop = 0;

        layout();
        restoreAnchor(anchor);
    }

    function cell(file) {
        const img = el("img", { src: thumbUrl(file, state.thumb), decoding: "async", draggable: false });
        img.onerror = () => (img.style.visibility = "hidden");

        const c = el("div", { className: "ib-cell", title: file.path, draggable: true }, img);
        if (file.kind === "video") {
            c.append(el("span", { className: "ib-badge", textContent: "VIDEO" }));
            hoverPlay(c, file);
        }
        if (file.fav) c.append(el("i", { className: "ib-fav icon-[lucide--star]" }));

        c.onclick = () => openLightbox(indexOf(file));
        c.oncontextmenu = (e) => {
            e.preventDefault();
            c.classList.add("menu-open");
            showMenu(e, menuEntries(file), () => c.classList.remove("menu-open"));
        };
        c.ondragstart = (e) => {
            e.dataTransfer.setData("text/uri-list", new URL(fileUrl(file.path), location.href).href);
        };
        return c;
    }

    function indexOf(file) {
        return state.files.findIndex((f) => f.path === file.path);
    }

    async function toggleFavorite(file) {
        file.fav = !file.fav;
        await saveFavorite(file, file.fav);

        if (state.fav && !file.fav) {
            const anchor = anchorFile();
            state.files.splice(indexOf(file), 1);
            count.textContent = `${state.files.length} files`;
            layout();
            restoreAnchor(anchor);
            return;
        }

        tiles.get(file.path)?.remove();
        tiles.delete(file.path);
        render();
    }

    async function confirmDelete(file) {
        const ok = await app.extensionManager.dialog.confirm({ title: "Delete output", message: `Delete ${file.path}?`, type: "delete" });
        if (!ok) return false;
        await deleteFiles([file.path]);

        const anchor = anchorFile();
        state.files.splice(indexOf(file), 1);
        count.textContent = `${state.files.length} files`;
        layout();
        restoreAnchor(anchor);
        return true;
    }

    function menuEntries(file) {
        return [
            ["Inspect", "zoom-in", () => openLightbox(indexOf(file))],
            ["Add to current workflow", "plus", () => addLoaderNode(file)],
            ["Open workflow", "workflow", () => loadWorkflow(file)],
            [file.fav ? "Remove from favorites" : "Add to favorites", "star", () => toggleFavorite(file)],
            null,
            ["Copy prompt", "copy", () => copyPrompt(file)],
            ["Copy path", "link", () => navigator.clipboard.writeText(file.path)],
            ["Open in new tab", "external-link", () => window.open(fileUrl(file.path), "_blank")],
            ["Download", "download", () => download(file)],
            null,
            ["Delete", "trash-2", () => confirmDelete(file), true],
        ];
    }

    function resizeRail() {
        const dpr = window.devicePixelRatio;
        canvas.width = rail.clientWidth * dpr;
        canvas.height = rail.clientHeight * dpr;

        const style = getComputedStyle(rail);
        state.colors = { muted: style.color, accent: style.getPropertyValue("--primary-background").trim() || style.color };
        drawRail();
    }

    function drawRail() {
        const days = state.days;
        const dpr = window.devicePixelRatio;
        const w = rail.clientWidth;
        const h = rail.clientHeight;
        const ctx = canvas.getContext("2d");

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (!days.length || !state.colors) return;

        const slot = h / days.length;
        const gap = slot > 4 ? 1 : 0;
        let max = 0;
        for (const day of days) max = Math.max(max, day.count);

        days.forEach((day, i) => {
            const len = Math.max(2, Math.sqrt(day.count / max) * (w - 4));
            const active = day.key === state.currentDay || i === state.hoverDay;
            ctx.globalAlpha = active ? 1 : 0.45;
            ctx.fillStyle = active ? state.colors.accent : state.colors.muted;
            ctx.fillRect((w - len) / 2, i * slot, len, Math.max(1, slot - gap));
        });
    }

    function dayAt(clientY) {
        const rect = rail.getBoundingClientRect();
        const i = Math.floor(((clientY - rect.top) / rect.height) * state.days.length);
        return Math.min(Math.max(i, 0), state.days.length - 1);
    }

    rail.onpointermove = (e) => {
        if (!state.days.length) return;
        const i = dayAt(e.clientY);
        const day = state.days[i];

        bubble.textContent = `${dayLabel(day.key)} · ${day.count}`;
        bubble.style.top = e.clientY - rail.getBoundingClientRect().top + "px";
        bubble.hidden = false;

        if (state.hoverDay !== i) {
            state.hoverDay = i;
            drawRail();
        }
        if (rail.hasPointerCapture(e.pointerId)) scroller.scrollTop = day.top;
    };

    rail.onpointerdown = (e) => {
        if (!state.days.length) return;
        rail.setPointerCapture(e.pointerId);
        scroller.scrollTop = state.days[dayAt(e.clientY)].top;
    };

    rail.onpointerleave = () => {
        bubble.hidden = true;
        state.hoverDay = -1;
        drawRail();
    };

    let scrollFrame;
    scroller.addEventListener("scroll", () => {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(render);
    }, { passive: true });

    let lastWidth = 0;
    const resize = new ResizeObserver(() => {
        if (scroller.clientWidth !== lastWidth) {
            lastWidth = scroller.clientWidth;
            scheduleLayout();
        } else {
            render();
            resizeRail();
        }
    });
    resize.observe(scroller);

    function openLightbox(index) {
        const stage = el("div", { className: "ib-stage" });
        const prompt = el("div", { className: "ib-prompt" });
        const actions = el("div", { className: "ib-actions" });
        const box = el("div", { className: "ib-lightbox", tabIndex: -1 }, stage, el("div", { className: "ib-info" }, prompt, actions));

        function close() {
            box.remove();
        }

        function show(i) {
            if (i < 0 || i >= state.files.length) return;
            index = i;
            const file = state.files[i];

            const prev = el("i", { className: "ib-nav icon-[lucide--chevron-left]", onclick: () => show(index - 1) });
            const next = el("i", { className: "ib-nav icon-[lucide--chevron-right]", onclick: () => show(index + 1) });
            prev.style.left = "0";
            next.style.right = "0";
            stage.replaceChildren(fullMedia(file), prev, next);

            const header = `${file.path}  ·  ${new Date(file.mtime * 1000).toLocaleString()}\n\n`;
            prompt.textContent = header;
            fetchPrompt(file).then((text) => {
                if (state.files[index] === file) prompt.textContent = header + (text || "(no prompt metadata)");
            });

            const remove = button("Delete", "trash-2", async () => {
                if (!(await confirmDelete(file))) return;
                if (!state.files.length) return close();
                show(Math.min(index, state.files.length - 1));
            }, "danger");
            remove.classList.add("ib-delete");

            actions.replaceChildren(
                button("Add to workflow", "plus", () => {
                    addLoaderNode(file);
                    close();
                }),
                button("Open workflow", "workflow", async () => (await loadWorkflow(file)) && close()),
                button("Copy prompt", "copy", () => copyPrompt(file)),
                button("Download", "download", () => download(file)),
                remove,
                button("Close", "x", close)
            );
        }

        box.onkeydown = (e) => {
            if (e.key === "Escape") close();
            else if (e.key === "ArrowLeft") show(index - 1);
            else if (e.key === "ArrowRight") show(index + 1);
            else if (e.key === "Delete") actions.querySelector(".ib-delete").click();
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        stage.onclick = (e) => e.target === stage && close();

        document.body.append(box);
        box.focus();
        show(index);
    }

    let debounce;
    function runSearch() {
        clearTimeout(debounce);
        state.q = search.value.trim();
        loadIndex(false);
    }

    search.oninput = () => {
        clearTimeout(debounce);
        debounce = setTimeout(runSearch, 250);
    };
    search.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Enter") runSearch();
    };

    let refresh;
    const onUpdated = () => {
        clearTimeout(refresh);
        refresh = setTimeout(() => loadIndex(true), 500);
    };
    api.addEventListener("executed", onUpdated);
    api.addEventListener("image-browser-updated", onUpdated);

    loadIndex(false);
    return () => {
        resize.disconnect();
        api.removeEventListener("executed", onUpdated);
        api.removeEventListener("image-browser-updated", onUpdated);
    };
}

let destroy;

app.registerExtension({
    name: "comfy-durable.browser",
    setup() {
        app.extensionManager.registerSidebarTab({
            id: "image-browser",
            icon: "icon-[lucide--images]",
            title: "Outputs",
            tooltip: "Output browser (persistent)",
            type: "custom",
            render: (root) => {
                destroy?.();
                root.replaceChildren();
                destroy = createBrowser(root);
            },
            destroy: () => destroy?.(),
        });
    },
});
