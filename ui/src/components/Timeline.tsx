import type { LogLine } from "../types";

const time = (t: number) => new Date(t).toLocaleTimeString([], { hour12: false });

/** A live conversation between the browser and the server. Newest message on top. */
export default function Timeline({ log }: { log: LogLine[] }) {
  return (
    <section className="story" aria-label="What is happening">
      <div className="story-head">
        <h2>What is happening</h2>
        <span>Every message between your browser and the server, newest first</span>
      </div>

      <div className="story-ends">
        <b>Your browser</b>
        <b>Server</b>
      </div>

      <ol className="story-list">
        {log.length === 0 && <li className="note-row"><span className="note">Nothing yet. Press Upload and watch the messages fly.</span></li>}
        {log.slice().reverse().map((l) => (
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
    </section>
  );
}
