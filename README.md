# comfyui-durable

A lightweight ComfyUI custom node that adds two quality-of-life features:

1. **Durable prompt queue** — persists running and pending prompts to disk so queued jobs survive ComfyUI restarts or crashes (prompts that crash the server twice are automatically dropped to avoid crash loops).
2. **Indexed output browser** — a fast, virtualized sidebar gallery for your `output/` directory backed by SQLite and cached WebP thumbnails.

## Features

- **Durable Queue (`durable_queue.py`)**: Automatically saves the running and pending queue on every queue update and restores it on startup.
- **Fast Search & Filtering**:
  - Full-text search across embedded prompts (or toggle **Whole workflow** to search the full workflow JSON).
  - Filter by media type (**All** / **Images** / **Videos**) and **Favorites**.
  - Filter by **Model** (checkpoint / UNET / diffusion model) and **LoRA** (multi-select AND matching, scoped to the active model).
- **Grouping / Deduplication**:
  - **Reruns**: collapses identical workflow + prompt runs with different seeds into a single `×N` stack.
  - **Same prompt**: collapses all outputs sharing the same prompt text across different workflows or models.
  - Click the `×N` badge (or use the context menu / fullscreen viewer) to expand a stack.
- **Workflow & Node Actions**: Open an image's embedded workflow, drop it directly onto the canvas as a `LoadImage` / `LoadVideo` node, copy its prompt, or drag-and-drop it out of the sidebar.
- **Fullscreen Viewer**:
  - `←` / `→` — previous / next output
  - `F` — toggle favorite
  - `Del` — delete (with confirmation)
  - `Esc` — close

## Installation

Clone into your ComfyUI `custom_nodes` directory and restart ComfyUI:

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/mircodz/comfyui-durable.git
```

Install dependencies if `av` (PyAV) is not already in your ComfyUI Python environment:

```bash
pip install -r comfyui-durable/requirements.txt
```

## Storage

All runtime state is stored under ComfyUI's user directory (`folder_paths.get_user_directory()`):

- `durable_queue.json` — persisted queue state
- `comfy_durable.db` — SQLite metadata index and favorites
- `image_browser_thumbs/` — cached WebP thumbnails

## License

MIT
