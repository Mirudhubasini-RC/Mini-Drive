import { useEffect, useRef } from "react";
import type { LogLine } from "../types";

const time = (t: number) => new Date(t).toLocaleTimeString([], { hour12: false });

/** A live conversation between the browser and the server. First message at the top, newest at the bottom. */
export default function Timeline({ log }: { log: LogLine[] }) {
  const box = useRef<HTMLDivElement>(null);
  const following = useRef(true); // stop following if the reader scrolls up

  useEffect(() => {
    if (log.length === 0) following.current = true; // a fresh upload starts again at the top
    const el = box.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [log.length]);

  return (
    <section className="story" aria-label="What is happening">
      <div className="story-head">
        <h2>What is happening</h2>
        <span>Every message between your browser and the server, from the first to the latest. Scroll to read back.</span>
      </div>

      <div className="story-ends">
        <b>Your browser</b>
        <b>Server</b>
      </div>

      <div
        className="story-scroll"
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
      <ol className="story-list">
        {log.length === 0 && <li className="note-row"><span className="note">Nothing yet. Press Upload and watch the messages fly.</span></li>}
        {log.map((l) => (
          <li key={l.id} className={`ev ${l.kind}`}>
            <span className="ev-time">{time(l.time)}{l.lane ? <em>Lane {l.lane}</em> : null}{l.file && <strong title={l.file}>{l.file}</strong>}</span>
            {l.method ? (
              <div className="ev-body">
                <div className="arrow right"><span className="lbl"><i className="verb">{l.method}</i>{l.req}</span></div>
                <div className="arrow left"><span className="lbl">{l.res}</span></div>
              </div>
            ) : (
              <div className="ev-body note-row"><span className="note">{l.text}</span></div>
            )}
          </li>
        ))}
      </ol>
      </div>
    </section>
  );
}
