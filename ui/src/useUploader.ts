import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { CHUNK, DONE, INFLIGHT, PENDING } from "./types";
import type { Item, LogLine, Stats } from "./types";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const MAX_LOG = 12;
const MAX_SPEED_SAMPLES = 40;

/**
 * All the upload logic lives here. The data sits in refs (plain mutable objects)
 * and `bump()` tells React to redraw, so a fast upload doesn't copy arrays on every chunk.
 */
export function useUploader() {
  const items = useRef<Item[]>([]);
  const log = useRef<LogLine[]>([]);
  const speed = useRef<number[]>([]);
  const stats = useRef<Stats>({
    bytes: 0, chunks: 0, retries: 0, startedAt: 0, finishedAt: 0, running: false, lanes: 0,
  });
  const pausedRef = useRef(false);
  const nextId = useRef(1);
  const [paused, setPausedState] = useState(false);
  const [, bump] = useReducer((x: number) => x + 1, 0);

  const say = (lane: number, text: string, kind: LogLine["kind"] = "info") => {
    log.current = [...log.current, { id: nextId.current++, time: Date.now(), lane, text, kind }].slice(-MAX_LOG);
  };

  const exchange = (lane: number, file: string, method: "POST" | "PUT" | "GET", req: string, res: string, kind: LogLine["kind"]) => {
    log.current = [...log.current, { id: nextId.current++, time: Date.now(), lane, kind, file, method, req, res }].slice(-MAX_LOG);
  };

  // While uploading: sample the speed twice a second (this draws the chart) and keep the clock moving.
  useEffect(() => {
    let last = 0;
    const timer = setInterval(() => {
      const s = stats.current;
      if (!s.running) return;
      speed.current = [...speed.current, (s.bytes - last) * 2].slice(-MAX_SPEED_SAMPLES);
      last = s.bytes;
      bump();
    }, 500);
    return () => clearInterval(timer);
  }, []);

  const addFiles = useCallback((files: File[]) => {
    const fresh: Item[] = files.map((file) => ({
      id: nextId.current++,
      file,
      status: "queued",
      sent: 0,
      chunks: new Uint8Array(Math.max(1, Math.ceil(file.size / CHUNK))),
      lane: null,
    }));
    items.current = [...items.current, ...fresh];
    bump();
  }, []);

  const remove = useCallback((id: number) => {
    if (stats.current.running) return;
    items.current = items.current.filter((i) => i.id !== id);
    bump();
  }, []);

  const reset = useCallback(() => {
    if (stats.current.running) return;
    items.current = [];
    log.current = [];
    speed.current = [];
    stats.current = { bytes: 0, chunks: 0, retries: 0, startedAt: 0, finishedAt: 0, running: false, lanes: 0 };
    bump();
  }, []);

  const togglePause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setPausedState(pausedRef.current);
    say(0, pausedRef.current ? "Paused: no new chunks leave the browser" : "Resumed", "warn");
    bump();
  }, []);

  async function uploadOne(item: Item, lane: number) {
    const n = lane + 1;
    const name = item.file.name;
    item.lane = lane;
    item.status = "uploading";
    bump();

    const start = await fetch("/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, size: item.file.size }),
    });
    if (!start.ok) throw new Error("could not start");
    const { id } = (await start.json()) as { id: string };
    exchange(n, name, "POST", `"${name}" · ${item.file.size} bytes`, `201 · upload id ${id.slice(0, 8)}`, "ok");

    let offset = 0;
    let done = false;
    let failures = 0;

    while (!done) {
      while (pausedRef.current) await wait(200);
      const index = Math.floor(offset / CHUNK);
      try {
        const piece = item.file.slice(offset, offset + CHUNK);
        item.chunks[index] = INFLIGHT;
        item.status = "uploading";
        bump();
        const res = await fetch(`/uploads/${id}?offset=${offset}`, { method: "PUT", body: piece });
        if (!res.ok && res.status !== 409) throw new Error(`server said ${res.status}`);
        const answer = (await res.json()) as { received: number; done: boolean };

        if (res.status === 409) {
          // Wrong spot: the server tells us where it really is, so we jump there.
          exchange(n, name, "PUT", `chunk ${index + 1} at offset ${offset}`, `409 · continue from ${answer.received}`, "warn");
          item.chunks[index] = PENDING;
        } else {
          stats.current.bytes += answer.received - offset;
          stats.current.chunks++;
          exchange(n, name, "PUT", `chunk ${index + 1}/${item.chunks.length} · ${piece.size} bytes`, `200 · ${answer.received} bytes stored`, "ok");
        }
        offset = answer.received;
        done = answer.done;
        failures = 0;
        item.sent = offset;
        item.chunks.fill(DONE, 0, Math.floor(offset / CHUNK));
        if (done) item.chunks.fill(DONE);
      } catch (err) {
        item.chunks[index] = PENDING;
        if (++failures > 8) throw err;
        stats.current.retries++;
        item.status = "retrying";
        const delay = Math.min(1000 * 2 ** (failures - 1), 10000);
        exchange(n, name, "PUT", `chunk ${index + 1}`, `no answer · retry ${failures} in ${delay / 1000}s`, "warn");
        bump();
        await wait(delay);
        try {
          const check = await fetch(`/uploads/${id}`);
          const info = (await check.json()) as { received?: number };
          exchange(n, name, "GET", "how much do you have?", `${info.received ?? offset} bytes`, "info");
          offset = info.received ?? offset;
        } catch {
          /* keep the old offset and try again */
        }
      }
    }
    item.status = "done";
    item.lane = null;
    say(n, `"${name}" finished`, "ok");
    bump();
  }

  const start = useCallback(async (limit: number) => {
    const s = stats.current;
    if (s.running) return;
    const queue = items.current.filter((i) => i.status === "queued");
    if (!queue.length) return;
    speed.current = [];
    log.current = [];
    Object.assign(s, { bytes: 0, chunks: 0, retries: 0, startedAt: Date.now(), finishedAt: 0, running: true, lanes: limit });
    say(0, `Starting ${queue.length} file(s), ${limit} at a time`);
    bump();

    // Every lane is a worker that keeps taking the next file from the line.
    async function worker(lane: number) {
      while (queue.length) {
        const item = queue.shift()!;
        try {
          await uploadOne(item, lane);
        } catch {
          item.status = "failed";
          item.lane = null;
          say(lane + 1, `"${item.file.name}" failed`, "warn");
          bump();
        }
      }
    }
    await Promise.all(Array.from({ length: limit }, (_, lane) => worker(lane)));

    s.running = false;
    s.finishedAt = Date.now();
    pausedRef.current = false;
    setPausedState(false);
    say(0, "All lanes are empty. Upload finished", "ok");
    bump();
  }, []);

  return {
    items: items.current,
    log: log.current,
    speed: speed.current,
    stats: stats.current,
    paused,
    addFiles,
    remove,
    reset,
    start,
    togglePause,
  };
}
