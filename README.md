# Mini Drive

A small Google Drive-style uploader. It sends files in chunks, uploads several at once, and resumes after a dropped connection, with a live view of what happens between the browser and the server.

## What it does

1. **Cuts files into pieces.** Every file is split into 256 KB chunks.
2. **Sends several files at once.** Up to 3 files travel side by side, each in its own "lane".
3. **Picks up where it stopped.** If the connection drops, the page waits (1s, 2s, 4s...), asks the server how much it already has, and continues from there.
4. **Shows you everything.** A live view shows speed, a numbered grid of chunks per file, and every request and reply between the browser and the server.

## Run it with Docker (easiest)

1. Install Docker Desktop from docker.com and open it. Wait until it says it is running.
2. Open a terminal in this folder and run:

       docker compose up --build

3. Open http://localhost:8000 in your browser.
4. Press Ctrl+C in the terminal to stop.

The first build takes a few minutes. After that, `docker compose up` is quick.

## Run it without Docker (for development)

You need two terminals.

**Terminal 1: the server**

    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    python app.py

**Terminal 2: the React page**

    cd ui
    npm install
    npm run dev

Open http://localhost:5173. The page forwards its upload calls to the server on port 8000.

## How an upload works

| Step | Call | Plain English |
|---|---|---|
| 1 | `POST /uploads` | "I want to send cat.jpg, 5 MB." The server replies with an id. |
| 2 | `PUT /uploads/<id>?offset=N` | "Here are the bytes starting at position N." Repeated for every chunk. |
| 3 | `GET /uploads/<id>` | "My wifi died. How much do you already have?" |

If a chunk arrives at the wrong position, the server answers `409` and says where to continue. The size of the half-finished file on disk is the progress, so the server tracks nothing else.

## Try these

1. **See waiting.** Upload 6 files, then compare how long they take against the same files one at a time. Each chunk waits 200 ms to pretend the internet is slow.
2. **Watch the conversation.** The "What is happening" panel shows each request and reply as it happens.
3. **Break it.** Start a big upload. In a second terminal run `docker compose restart server`. The page retries and the upload continues instead of starting again.
4. **Threads vs processes.** While it is running, in a second terminal:

       docker compose exec server python experiment.py

5. **See what a volume does.** Run `docker compose down`, then `docker compose up`. Your files are still there:

       docker compose exec server ls /data/done

6. **Change a setting without touching code.** In `compose.yaml` set `NETWORK_DELAY_MS` to "1000", then run `docker compose up` again.

## What each file does

| File | Job |
|---|---|
| `app.py` | The server. Receives chunks and joins them. |
| `ui/` | The React + TypeScript page (Vite). |
| `ui/src/useUploader.ts` | All the upload logic: queue, lanes, chunks, retries. |
| `ui/src/theme.ts` | Every color, font and size in one place. |
| `ui/src/components/` | Drop zone, file list, live view, and the conversation panel. |
| `index.html` | The original plain page. Used only when you run `python app.py` without Docker. |
| `experiment.py` | The stopwatch test: threads vs processes. |
| `requirements.txt` | The Python packages we need. |
| `Dockerfile` | Builds the React page, then packs it with the server into one image. |
| `compose.yaml` | How to run it: port, settings, storage. |

## Docker commands worth remembering

| Command | Plain English |
|---|---|
| `docker compose up --build` | Build the image and start the container |
| `docker compose ps` | What is running? |
| `docker compose logs -f` | Show me what it is printing |
| `docker compose exec server sh` | Let me step inside the container |
| `docker compose down` | Stop and delete the container, keep the files |
| `docker compose down -v` | Same, but delete the uploaded files too |

This is for learning on your own computer. It has no login, so don't put it on the internet as it is.
