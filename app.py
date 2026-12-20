"""Mini uploader server: receives files in small pieces ("chunks").

The idea is the same as Google's public "resumable upload" recipe:
  1. POST /uploads        -> "I want to send cat.jpg, 5 MB"  -> server gives an id
  2. PUT  /uploads/<id>   -> "here are bytes 0 to 1048575"   (repeat until done)
  3. GET  /uploads/<id>   -> "my wifi died, how much do you already have?"
"""
import json
import os
import threading
import time
import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename

HERE = Path(__file__).parent
# Settings come from environment variables, so Docker can change them
# without anybody editing this code.
DATA = Path(os.environ.get("DATA_DIR", HERE / "data"))
DELAY = int(os.environ.get("NETWORK_DELAY_MS", "200")) / 1000
PARTS, DONE = DATA / "parts", DATA / "done"
PARTS.mkdir(parents=True, exist_ok=True)
DONE.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024  # refuse giant chunks
write_lock = threading.Lock()  # only one thread may write at a time


UI = HERE / "ui_dist"  # the built React page; only exists inside the Docker image


@app.get("/")
def home():
    return send_from_directory(UI if UI.exists() else HERE, "index.html")


@app.get("/assets/<path:name>")
def assets(name):
    return send_from_directory(UI / "assets", name)


@app.post("/uploads")
def start_upload():
    info = request.get_json()
    name = secure_filename(str(info["name"])) or "file"
    upload_id = str(uuid.uuid4())
    (PARTS / f"{upload_id}.json").write_text(
        json.dumps({"name": name, "size": int(info["size"])}))
    (PARTS / f"{upload_id}.part").touch()
    print(f"START  {name}", flush=True)
    return jsonify(id=upload_id, received=0), 201


def status_of(upload_id):
    """The size of the half-finished file IS our progress. Nothing else to track."""
    info_file = PARTS / f"{upload_id}.json"
    if not info_file.exists():
        return None
    info = json.loads(info_file.read_text())
    part = PARTS / f"{upload_id}.part"
    finished = not part.exists()
    info["received"] = info["size"] if finished else part.stat().st_size
    info["done"] = finished
    return info


@app.get("/uploads/<uuid:upload_id>")
def check_upload(upload_id):
    info = status_of(upload_id)
    return (jsonify(info), 200) if info else (jsonify(error="unknown upload"), 404)


@app.put("/uploads/<uuid:upload_id>")
def receive_chunk(upload_id):
    offset = int(request.args["offset"])  # where in the file this chunk belongs
    chunk = request.get_data()
    time.sleep(DELAY)  # pretend the internet is slow: this thread just WAITS here

    with write_lock:
        info = status_of(upload_id)
        if info is None:
            return jsonify(error="unknown upload"), 404
        if offset != info["received"] or offset + len(chunk) > info["size"]:
            # Wrong piece. Tell the sender where to continue from.
            return jsonify(info), 409
        part = PARTS / f"{upload_id}.part"
        with part.open("ab") as f:
            f.write(chunk)
        received = offset + len(chunk)
        done = received == info["size"]
        if done:
            part.rename(DONE / f"{str(upload_id)[:8]}_{info['name']}")

    print(f"CHUNK  {info['name']}  {received}/{info['size']} bytes  "
          f"by thread {threading.current_thread().name}", flush=True)
    return jsonify(received=received, done=done)


if __name__ == "__main__":
    app.run(port=8000, threaded=True)
