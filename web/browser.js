import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const HEADER = 34;
const GAP = 4;
const PAD = 6;
const OVERSCAN = 800;

const css = `
.ib-root { display: flex; flex-direction: column; height: 100%; overflow: hidden; font-size: 13px; color: var(--base-foreground); background: var(--interface-panel-surface); }
.ib-bar { flex: none; display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-bottom: 1px solid var(--interface-stroke); }
.ib-row { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
.ib-row.nowrap { flex-wrap: nowrap; gap: 8px; }
.ib-search { position: relative; flex: 1; min-width: 0; }
.ib-search > [class*=icon-] { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted-foreground); pointer-events: none; }
.ib-search input { width: 100%; height: 30px; padding: 0 10px 0 32px; border: 1px solid transparent; border-radius: 8px; outline: none; font: inherit; color: inherit; background: var(--secondary-background); }
.ib-search input:focus { border-color: var(--border-default); }
.ib-btn { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: none; border-radius: 8px; font: inherit; font-size: 12px; cursor: pointer; color: inherit; background: var(--secondary-background); }
.ib-btn:hover { background: var(--secondary-background-hover); }
.ib-btn.ghost { background: transparent; color: var(--muted-foreground); }
.ib-btn.ghost:hover { background: var(--secondary-background-hover); color: var(--base-foreground); }
.ib-btn.active { background: var(--primary-background); color: #fff; }
.ib-btn.danger { background: var(--destructive); color: #fff; }
.ib-count { margin-left: auto; color: var(--muted-foreground); font-size: 12px; white-space: nowrap; }
.ib-size { flex: none; display: flex; align-items: center; gap: 5px; color: var(--muted-foreground); }
.ib-size input { width: 72px; accent-color: var(--primary-background); }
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
.ib-stack { position: absolute; right: 4px; bottom: 4px; font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 10px; background: #000b; color: #fff; cursor: pointer; border: 1px solid #fff3; line-height: 1.4; }
.ib-stack:hover { background: var(--primary-background); border-color: transparent; }
.ib-fav { position: absolute; right: 4px; top: 4px; width: 16px; height: 16px; color: var(--color-brand-yellow, #fd0); filter: drop-shadow(0 0 2px #000); pointer-events: none; }
.ib-chips { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
.ib-chips:empty { display: none; }
.ib-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; height: 24px; padding: 0 6px 0 8px; border-radius: 12px; font-size: 11px; background: var(--secondary-background); color: var(--base-foreground); }
.ib-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ib-chip button { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; padding: 0; border: none; border-radius: 50%; background: transparent; color: var(--muted-foreground); cursor: pointer; }
.ib-chip button:hover { background: var(--secondary-background-hover); color: var(--base-foreground); }
.ib-popover { position: fixed; z-index: 10001; width: 280px; max-width: calc(100vw - 16px); max-height: 360px; display: flex; flex-direction: column; padding: 6px; border-radius: 8px; font-size: 12px; background: var(--interface-panel-surface); border: 1px solid var(--border-default); color: var(--base-foreground); box-shadow: var(--shadow-lg); }
.ib-popover input { width: 100%; height: 28px; margin-bottom: 6px; padding: 0 8px; border: 1px solid var(--border-default); border-radius: 6px; outline: none; font: inherit; color: inherit; background: var(--secondary-background); }
.ib-popover-list { overflow-y: auto; flex: 1; min-height: 0; }
.ib-popover-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; cursor: pointer; }
.ib-popover-item:hover { background: var(--secondary-background-hover); }
.ib-popover-item.selected { background: var(--primary-background); color: #fff; }
.ib-popover-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ib-popover-count { flex: none; font-size: 11px; opacity: .7; }
.ib-empty { padding: 20px; color: var(--muted-foreground); text-align: center; }
.ib-lightbox { position: fixed; inset: 0; z-index: 10000; background: #0a0a0ce8; backdrop-filter: blur(8px); display: flex; flex-direction: column; color: #eee; }
.ib-lb-top { flex: none; display: flex; align-items: center; gap: 10px; padding: 10px 16px; background: linear-gradient(to bottom, #0009, transparent); font-size: 12px; color: #ddd; }
.ib-lb-title { font-weight: 500; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ib-lb-sub { color: #aaa; white-space: nowrap; }
.ib-lb-pos { margin-left: auto; padding: 2px 8px; border-radius: 10px; background: #fff1; color: #ccc; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ib-lb-close { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: none; border-radius: 8px; background: #fff1; color: #eee; cursor: pointer; }
.ib-lb-close:hover { background: #fff3; color: #fff; }
.ib-stage { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; position: relative; padding: 8px 64px 16px; }
.ib-stage img, .ib-stage video { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; box-shadow: 0 12px 40px #0009; }
.ib-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; border: none; border-radius: 50%; background: #0007; color: #fff; cursor: pointer; opacity: .7; transition: opacity .15s, background .15s; }
.ib-nav:hover { opacity: 1; background: #000b; }
.ib-nav:disabled { opacity: .18; pointer-events: none; }
.ib-nav.prev { left: 14px; }
.ib-nav.next { right: 14px; }
.ib-info { flex: none; padding: 12px 16px; display: flex; gap: 16px; align-items: flex-start; border-top: 1px solid var(--interface-stroke); color: var(--base-foreground); background: var(--interface-panel-surface); }
.ib-meta-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ib-meta-tags { display: flex; gap: 6px; flex-wrap: wrap; }
.ib-meta-tags:empty { display: none; }
.ib-meta-tag { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 6px; font-size: 11px; background: var(--secondary-background); color: var(--base-foreground); }
.ib-meta-tag b { font-weight: 600; color: var(--muted-foreground); }
.ib-prompt { max-height: 96px; overflow-y: auto; white-space: pre-wrap; font-size: 12px; line-height: 1.45; color: var(--base-foreground); opacity: .85; }
.ib-actions { flex: none; display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; max-width: 48%; }
.ib-btn.fav-on { background: #f5b80028; color: var(--color-brand-yellow, #f5b800); }
.ib-btn.fav-on:hover { background: #f5b80040; }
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

function shortAssetName(name) {
    const base = name.split("/").pop();
    return base.replace(/\.(safetensors|ckpt|pt|pth|bin|gguf|sft)$/i, "");
}

async function fetchPromptInfo(file) {
    const res = await api.fetchApi(`/image-browser/prompt?path=${encodeURIComponent(file.path)}`);
    if (!res.ok) return { prompt: "", models: [], loras: [] };
    const data = await res.json();
    return { prompt: data.prompt || "", models: data.models || [], loras: data.loras || [] };
}

async function fetchPrompt(file) {
    return (await fetchPromptInfo(file)).prompt;
}

async function fetchAssets(model) {
    const params = model ? `?model=${encodeURIComponent(model)}` : "";
    const res = await api.fetchApi(`/image-browser/assets${params}`);
    return res.ok ? await res.json() : { models: [], loras: [] };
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

function showPicker(anchor, { items, selected, multi, placeholder, onSelect }) {
    document.querySelector(".ib-popover")?.remove();
    const pop = el("div", { className: "ib-popover" });
    const filter = el("input", { type: "search", placeholder });
    const list = el("div", { className: "ib-popover-list" });
    const chosen = new Set(selected);

    function renderList() {
        const q = filter.value.trim().toLowerCase();
        const matches = q ? items.filter(([name]) => name.toLowerCase().includes(q)) : items;
        if (!matches.length) {
            list.replaceChildren(el("div", { className: "ib-empty", textContent: items.length ? "No matches" : "None indexed yet" }));
            return;
        }
        list.replaceChildren(
            ...matches.map(([name, n]) => {
                const isSel = chosen.has(name);
                const row = el(
                    "div",
                    { className: "ib-popover-item" + (isSel ? " selected" : ""), title: name },
                    el("span", { className: "ib-popover-name", textContent: shortAssetName(name) }),
                    el("span", { className: "ib-popover-count", textContent: String(n) })
                );
                row.onclick = () => {
                    if (multi) {
                        if (chosen.has(name)) chosen.delete(name);
                        else chosen.add(name);
                        onSelect([...chosen]);
                        renderList();
                    } else {
                        onSelect(isSel ? "" : name);
                        close();
                    }
                };
                return row;
            })
        );
    }

    function close() {
        pop.remove();
        document.removeEventListener("pointerdown", outside, true);
        document.removeEventListener("keydown", onKey, true);
    }

    function outside(e) {
        if (!pop.contains(e.target) && !anchor.contains(e.target)) close();
    }

    function onKey(e) {
        if (e.key === "Escape") close();
    }

    filter.oninput = renderList;
    filter.onkeydown = (e) => e.stopPropagation();

    pop.append(filter, list);
    document.body.append(pop);
    renderList();

    const rect = anchor.getBoundingClientRect();
    const { width, height } = pop.getBoundingClientRect();
    pop.style.left = Math.max(4, Math.min(rect.left, innerWidth - width - 4)) + "px";
    pop.style.top = Math.max(4, Math.min(rect.bottom + 4, innerHeight - height - 4)) + "px";
    filter.focus();

    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", onKey, true);
}

function createBrowser(root) {
    const state = {
        q: "",
        scope: "prompt",
        kind: "",
        fav: false,
        group: "",
        groupId: "",
        groupLabel: "",
        model: "",
        loras: [],
        files: [],
        rows: [],
        days: [],
        tile: 110,
        thumb: 128,
        token: 0,
        currentDay: null,
        hoverDay: -1,
        colors: null,
    };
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

    const GROUP_LABELS = { "": "Group", run: "Group: Reruns", prompt: "Group: Prompt" };
    const groupBtn = toggle("Group", false, () => {
        const rect = groupBtn.getBoundingClientRect();
        showMenu(
            { clientX: rect.left, clientY: rect.bottom + 4 },
            [
                ["Off" + (state.group === "" ? " ✓" : ""), "layers", () => setGroup("")],
                ["Reruns (same workflow & prompt)" + (state.group === "run" ? " ✓" : ""), "copy", () => setGroup("run")],
                ["Same prompt (any workflow)" + (state.group === "prompt" ? " ✓" : ""), "text", () => setGroup("prompt")],
            ],
            () => {}
        );
    });
    groupBtn.title = "Collapse duplicate runs into stacks";

    const modelBtn = toggle("Model", false, async () => {
        const { models } = await fetchAssets("");
        showPicker(modelBtn, {
            items: models,
            selected: state.model ? [state.model] : [],
            multi: false,
            placeholder: "Filter models…",
            onSelect: (model) => {
                state.model = model;
                state.groupId = "";
                updateFilterControls();
                loadIndex(false);
            },
        });
    });
    modelBtn.title = "Filter by checkpoint or diffusion model";

    const loraBtn = toggle("LoRA", false, async () => {
        const { loras } = await fetchAssets(state.model);
        showPicker(loraBtn, {
            items: loras,
            selected: state.loras,
            multi: true,
            placeholder: "Filter LoRAs (all selected must match)…",
            onSelect: (selected) => {
                state.loras = selected;
                state.groupId = "";
                updateFilterControls();
                loadIndex(false);
            },
        });
    });
    loraBtn.title = "Filter by one or more LoRAs";

    const chips = el("div", { className: "ib-chips" });

    function setGroup(mode) {
        state.group = mode;
        state.groupId = "";
        state.groupLabel = "";
        updateFilterControls();
        loadIndex(false);
    }

    function openGroup(file) {
        if (!file.groupHash) return;
        state.groupId = file.groupHash;
        const unit = state.group === "prompt" ? "same prompt" : "reruns";
        state.groupLabel = `${file.groupCount} ${unit}`;
        updateFilterControls();
        loadIndex(false);
    }

    function makeChip(label, title, onRemove) {
        const x = el("button", { type: "button", title: "Clear filter", onclick: onRemove }, icon("x"));
        return el("span", { className: "ib-chip", title }, el("span", { textContent: label }), x);
    }

    function updateFilterControls() {
        groupBtn.replaceChildren(icon("layers"), GROUP_LABELS[state.group]);
        setToggle(groupBtn, state.group !== "");

        modelBtn.replaceChildren(icon("box"), state.model ? shortAssetName(state.model) : "Model");
        setToggle(modelBtn, !!state.model);

        loraBtn.replaceChildren(icon("sliders-horizontal"), state.loras.length ? `LoRA · ${state.loras.length}` : "LoRA");
        setToggle(loraBtn, state.loras.length > 0);

        const activeChips = [];
        if (state.model) {
            activeChips.push(
                makeChip(`Model: ${shortAssetName(state.model)}`, state.model, () => {
                    state.model = "";
                    state.groupId = "";
                    updateFilterControls();
                    loadIndex(false);
                })
            );
        }
        for (const lora of state.loras) {
            activeChips.push(
                makeChip(`LoRA: ${shortAssetName(lora)}`, lora, () => {
                    state.loras = state.loras.filter((l) => l !== lora);
                    state.groupId = "";
                    updateFilterControls();
                    loadIndex(false);
                })
            );
        }
        if (state.groupId) {
            activeChips.push(
                makeChip(`Showing ${state.groupLabel}`, "Return to grouped view", () => {
                    state.groupId = "";
                    state.groupLabel = "";
                    updateFilterControls();
                    loadIndex(false);
                })
            );
        }
        chips.replaceChildren(...activeChips);
    }

    updateFilterControls();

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
                el("div", { className: "ib-row nowrap" },
                    el("span", { className: "ib-search" }, icon("search"), search),
                    el("label", { className: "ib-size" }, icon("layout-grid"), size)
                ),
                el("div", { className: "ib-row" }, ...kindToggles, favToggle, scopeToggle, groupBtn, modelBtn, loraBtn, count),
                chips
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
        const params = new URLSearchParams({
            q: state.q,
            scope: state.scope,
            kind: state.kind,
            fav: state.fav ? "1" : "",
        });
        if (state.model) params.set("model", state.model);
        for (const lora of state.loras) params.append("lora", lora);
        if (state.group) params.set("group", state.group);
        if (state.groupId) params.set("group_id", state.groupId);

        const rows = await (await api.fetchApi(`/image-browser/index?${params}`)).json();
        if (token !== state.token) return;

        const anchor = keepPosition && anchorFile();
        state.files = rows.map(([path, mtime, kind, day, fav, groupCount, groupHash]) => ({
            path,
            mtime,
            kind,
            day,
            fav: !!fav,
            groupCount: groupCount || 1,
            groupHash: groupHash || null,
        }));
        const total = state.files.reduce((sum, f) => sum + f.groupCount, 0);
        count.textContent =
            state.group && !state.groupId && total !== state.files.length
                ? `${state.files.length} groups (${total} files)`
                : `${state.files.length} files`;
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
        if (file.groupCount > 1 && file.groupHash) {
            const stack = el("span", {
                className: "ib-stack",
                textContent: `×${file.groupCount}`,
                title: `Show all ${file.groupCount} outputs in this group`,
            });
            stack.onclick = (e) => {
                e.stopPropagation();
                openGroup(file);
            };
            c.append(stack);
        }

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
        const entries = [
            ["Inspect", "zoom-in", () => openLightbox(indexOf(file))],
        ];
        if (file.groupCount > 1 && file.groupHash) {
            entries.push([`Show all ${file.groupCount} in group`, "layers", () => openGroup(file)]);
        }
        entries.push(
            ["Add to current workflow", "plus", () => addLoaderNode(file)],
            ["Open workflow", "workflow", () => loadWorkflow(file)],
            [file.fav ? "Remove from favorites" : "Add to favorites", "star", () => toggleFavorite(file)],
            null,
            ["Copy prompt", "copy", () => copyPrompt(file)],
            ["Copy path", "link", () => navigator.clipboard.writeText(file.path)],
            ["Open in new tab", "external-link", () => window.open(fileUrl(file.path), "_blank")],
            ["Download", "download", () => download(file)],
            null,
            ["Delete", "trash-2", () => confirmDelete(file), true]
        );
        return entries;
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
        const topTitle = el("span", { className: "ib-lb-title" });
        const topDate = el("span", { className: "ib-lb-sub" });
        const topPos = el("span", { className: "ib-lb-pos" });
        const closeBtn = el("button", { className: "ib-lb-close", type: "button", title: "Close (Esc)", onclick: close }, icon("x"));
        const topBar = el("div", { className: "ib-lb-top" }, topTitle, topDate, topPos, closeBtn);

        const stage = el("div", { className: "ib-stage" });
        const metaTags = el("div", { className: "ib-meta-tags" });
        const prompt = el("div", { className: "ib-prompt" });
        const actions = el("div", { className: "ib-actions" });
        const box = el(
            "div",
            { className: "ib-lightbox", tabIndex: -1 },
            topBar,
            stage,
            el("div", { className: "ib-info" }, el("div", { className: "ib-meta-col" }, metaTags, prompt), actions)
        );

        function close() {
            box.remove();
        }

        function show(i) {
            if (i < 0 || i >= state.files.length) return;
            index = i;
            const file = state.files[i];

            topTitle.textContent = file.path;
            topTitle.title = file.path;
            topDate.textContent = new Date(file.mtime * 1000).toLocaleString();
            topPos.textContent = `${index + 1} / ${state.files.length}`;

            const prev = el("button", { className: "ib-nav prev", type: "button", disabled: index === 0, title: "Previous (←)", onclick: () => show(index - 1) }, icon("chevron-left"));
            const next = el("button", { className: "ib-nav next", type: "button", disabled: index === state.files.length - 1, title: "Next (→)", onclick: () => show(index + 1) }, icon("chevron-right"));
            stage.replaceChildren(fullMedia(file), prev, next);

            metaTags.replaceChildren();
            prompt.textContent = "";
            fetchPromptInfo(file).then(({ prompt: text, models, loras }) => {
                if (state.files[index] !== file) return;
                const tags = [];
                for (const m of models) {
                    tags.push(el("span", { className: "ib-meta-tag", title: m }, el("b", { textContent: "Model" }), shortAssetName(m)));
                }
                for (const l of loras) {
                    tags.push(el("span", { className: "ib-meta-tag", title: l }, el("b", { textContent: "LoRA" }), shortAssetName(l)));
                }
                metaTags.replaceChildren(...tags);
                prompt.textContent = text || "(no prompt metadata)";
            });

            const remove = button("Delete", "trash-2", async () => {
                if (!(await confirmDelete(file))) return;
                if (!state.files.length) return close();
                show(Math.min(index, state.files.length - 1));
            }, "danger");
            remove.classList.add("ib-delete");
            remove.title = "Delete (Del)";

            const fav = button(
                file.fav ? "Favorited" : "Favorite",
                "star",
                async () => {
                    await toggleFavorite(file);
                    if (!state.files.length) return close();
                    show(Math.min(indexOf(file) === -1 ? index : indexOf(file), state.files.length - 1));
                },
                file.fav ? "fav-on" : ""
            );
            fav.classList.add("ib-fav-btn");
            fav.title = "Toggle favorite (F)";

            const bar = [
                fav,
                button("Open workflow", "workflow", async () => (await loadWorkflow(file)) && close()),
                button("Add to workflow", "plus", () => {
                    addLoaderNode(file);
                    close();
                }),
            ];
            if (file.groupCount > 1 && file.groupHash) {
                bar.push(
                    button(`Show ${file.groupCount} in group`, "layers", () => {
                        close();
                        openGroup(file);
                    })
                );
            }
            bar.push(
                button("Copy prompt", "copy", () => copyPrompt(file)),
                button("Download", "download", () => download(file)),
                remove
            );
            actions.replaceChildren(...bar);
        }

        box.onkeydown = (e) => {
            if (e.key === "Escape") close();
            else if (e.key === "ArrowLeft") show(index - 1);
            else if (e.key === "ArrowRight") show(index + 1);
            else if (e.key === "Delete") actions.querySelector(".ib-delete").click();
            else if (e.key === "f" || e.key === "F") actions.querySelector(".ib-fav-btn").click();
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
