import { formatBytes, formatSeconds, formatSpeed } from "../format";
import { DONE, INFLIGHT } from "../types";
import type { Item, Stats } from "../types";

interface Props {
  items: Item[];
  speed: number[];
  stats: Stats;
  paused: boolean;
}

const MAX_CELLS = 48;

/** One numbered square per chunk. Past 48 chunks, squares stand for several chunks each. */
function cellsFor(chunks: Uint8Array): { state: "pending" | "partial" | "flying" | "done"; from: number; to: number }[] {
  const total = chunks.length;
  const count = Math.min(total, MAX_CELLS);
  return Array.from({ length: count }, (_, k) => {
    const from = Math.floor((k * total) / count);
    const to = Math.max(from + 1, Math.floor(((k + 1) * total) / count));
    let done = 0;
    let flying = false;
    for (let i = from; i < to; i++) {
      if (chunks[i] === DONE) done++;
      else if (chunks[i] === INFLIGHT) flying = true;
    }
    const state = done === to - from ? "done" : flying ? "flying" : done ? "partial" : "pending";
    return { state, from: from + 1, to };
  });
}

function Sparkline({ values }: { values: number[] }) {
  const w = 240, h = 56;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 4 - (v / max) * (h - 12)] as const);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Upload speed over time">
      {pts.length > 1 && (
        <>
          <polygon points={`0,${h} ${line} ${w},${h}`} className="area" />
          <polyline points={line} className="line" />
        </>
      )}
    </svg>
  );
}

export default function Visualizer({ items, speed, stats, paused }: Props) {
  const now = stats.finishedAt || Date.now();
  const elapsed = stats.startedAt ? now - stats.startedAt : 0;
  const current = speed.length ? speed[speed.length - 1] : 0;
  const laneItems = Array.from({ length: stats.lanes }, (_, lane) => items.find((i) => i.lane === lane && i.status !== "done"));
  const totalBytes = items.reduce((a, i) => a + i.file.size, 0);

  return (
    <section className="viz" aria-label="Upload visualizer">
      <h2>Live view</h2>

      <div className="tiles">
        <div className="tile"><b>{formatSpeed(paused ? 0 : current)}</b><span>speed now</span></div>
        <div className="tile"><b>{formatBytes(stats.bytes)}</b><span>of {formatBytes(totalBytes)} sent</span></div>
        <div className="tile"><b>{stats.chunks}</b><span>chunks delivered</span></div>
        <div className="tile"><b>{stats.retries}</b><span>retries</span></div>
        <div className="tile"><b>{elapsed ? formatSeconds(elapsed) : "—"}</b><span>elapsed</span></div>
      </div>

      <div className="chart"><Sparkline values={speed} /><span>Speed over time</span></div>

      <div className="pipes">
        <div className="ends"><span>Your browser</span><span>Server</span></div>
        {stats.lanes === 0 && <p className="empty">Press Upload. Each “lane” below is one file travelling at a time.</p>}
        {laneItems.map((it, lane) => {
          const active = !!it && !paused && it.status === "uploading";
          return (
            <div key={lane} className={`lane ${it ? "busy" : "idle"}`}>
              <div className="lane-head">
                <b>Lane {lane + 1}</b>
                <span className="lane-file">{it ? `${it.file.name} · ${it.chunks.length} chunk${it.chunks.length > 1 ? "s" : ""}` : stats.running ? "waiting for a file" : "free"}</span>
              </div>
              <div className={`pipe ${active ? "flow" : ""} ${it?.status === "retrying" ? "broken" : ""}`}>
                <i /><i /><i /><i />
              </div>
              <div className="grid" aria-hidden="true">
                {it ? cellsFor(it.chunks).map((c, k) => (
                  <span key={k} className={`cell ${c.state}`} title={c.from === c.to ? `chunk ${c.from}` : `chunks ${c.from} to ${c.to}`}>
                    {c.from === c.to ? c.from : ""}
                  </span>
                )) : null}
              </div>
            </div>
          );
        })}
        {stats.lanes > 0 && (
          <div className="legend">
            <span><i className="cell pending" /> not sent</span>
            <span><i className="cell flying" /> on the way</span>
            <span><i className="cell done" /> stored on server</span>
          </div>
        )}
      </div>
    </section>
  );
}
