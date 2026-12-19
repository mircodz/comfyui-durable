import json
import logging
import os

import folder_paths
from server import PromptServer

state_path = os.path.join(folder_paths.get_user_directory(), "durable_queue.json")

server = PromptServer.instance
queue = server.prompt_queue
retried = set()


def entry(item):
    number, prompt_id, prompt, extra_data, outputs, _sensitive = item
    return {"number": number, "prompt_id": prompt_id, "prompt": prompt, "extra_data": extra_data, "outputs": outputs}


def save():
    with queue.mutex:
        running = [entry(item) for item in queue.currently_running.values()]
        pending = [entry(item) for item in queue.queue]

    live = {e["prompt_id"] for e in running + pending}
    retried.intersection_update(live)

    tmp = state_path + ".tmp"
    with open(tmp, "w") as f:
        json.dump({"running": running, "pending": pending, "retried": sorted(retried)}, f)
    os.replace(tmp, state_path)


def restore():
    if not os.path.exists(state_path):
        return

    try:
        with open(state_path) as f:
            state = json.load(f)
    except (OSError, ValueError) as e:
        logging.warning(f"durable queue: could not read {state_path}: {e}")
        return

    already_retried = set(state.get("retried", []))
    items = []
    for e in state.get("running", []):
        if e["prompt_id"] in already_retried:
            logging.warning(f"durable queue: dropping prompt {e['prompt_id']}, the server died twice while running it")
            continue
        retried.add(e["prompt_id"])
        items.append(e)
    items += state.get("pending", [])

    for e in items:
        queue.put((e["number"], e["prompt_id"], e["prompt"], e["extra_data"], e["outputs"], {}))

    if items:
        server.number = max(server.number, max(e["number"] for e in items) + 1)
        logging.info(f"durable queue: restored {len(items)} queued prompt(s)")


original_queue_updated = server.queue_updated


def queue_updated():
    original_queue_updated()
    try:
        save()
    except OSError as e:
        logging.warning(f"durable queue: could not save queue: {e}")


restore()
server.queue_updated = queue_updated
save()
