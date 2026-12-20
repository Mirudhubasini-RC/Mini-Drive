"""Mini uploader server: receives files in small pieces ("chunks") and throws the bytes away.

This is a visualizer, so nothing is stored. The server only remembers how far each
upload got, which is all that "resume" needs.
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
STATE = Path(os.environ.get("STATE_DIR", HERE / "state"))
DELAY = int(os.environ.get("NETWORK_DELAY_MS", "200")) / 1000
STATE.mkdir(parents=True, exist_ok=True)
MAX_FILE = int(os.environ.get("MAX_FILE_MB", "100")) * 1024 * 1024  # refuse giant files

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024  # refuse giant chunks
write_lock = threading.Lock()  # only one thread may write at a time


UI = HERE / "ui_dist"  # the built React page; only exists inside the Docker image


@app.get("/")
def home():
    return send_from_directory(UI if UI.exists() else HERE, "index.html")


@app.get("/health")
def health():
    return jsonify(ok=True)  # a tiny page for uptime pingers to call


@app.get("/favicon.svg")
def favicon():
    return send_from_directory(UI if UI.exists() else HERE / "ui" / "public", "favicon.svg")


@app.get("/assets/<path:name>")
def assets(name):
    return send_from_directory(UI / "assets", name)


def forget_old_uploads():
    for f in STATE.glob("*.json"):
        if time.time() - f.stat().st_mtime > 3600:
            f.unlink(missing_ok=True)


@app.post("/uploads")
def start_upload():
    info = request.get_json()
    name = secure_filename(str(info["name"])) or "file"
    if int(info["size"]) > MAX_FILE:
        return jsonify(error=f"files over {MAX_FILE // 1024 // 1024} MB are not accepted"), 413
    upload_id = str(uuid.uuid4())
    forget_old_uploads()
    (STATE / f"{upload_id}.json").write_text(
        json.dumps({"name": name, "size": int(info["size"]), "received": 0, "done": False}))
    print(f"START  {name}", flush=True)
    return jsonify(id=upload_id, received=0), 201


def status_of(upload_id):
    """Just a tiny note: how many bytes have arrived so far."""
    note = STATE / f"{upload_id}.json"
    return json.loads(note.read_text()) if note.exists() else None


@app.get("/uploads/<uuid:upload_id>")
def check_upload(upload_id):
    info = status_of(upload_id)
    return (jsonify(info), 200) if info else (jsonify(error="unknown upload"), 404)


@app.put("/uploads/<uuid:upload_id>")
def receive_chunk(upload_id):
    offset = int(request.args["offset"])  # where in the file this chunk belongs
    chunk = request.get_data()  # the bytes really do travel here...
    time.sleep(DELAY)  # pretend the internet is slow: this thread just WAITS here

    with write_lock:
        info = status_of(upload_id)
        if info is None:
            return jsonify(error="unknown upload"), 404
        if offset != info["received"] or offset + len(chunk) > info["size"]:
            # Wrong piece. Tell the sender where to continue from.
            return jsonify(info), 409
        received = offset + len(chunk)  # ...and then we drop them. Nothing is saved.
        done = received == info["size"]
        info.update(received=received, done=done)
        (STATE / f"{upload_id}.json").write_text(json.dumps(info))

    print(f"CHUNK  {info['name']}  {received}/{info['size']} bytes  "
          f"by thread {threading.current_thread().name}", flush=True)
    return jsonify(received=received, done=done)


if __name__ == "__main__":
    app.run(port=8000, threaded=True)
