import Bubbles from "./components/Bubbles";
import FloatingFolders from "./components/FloatingFolders";
import DropZone from "./components/DropZone";
import FileList from "./components/FileList";
import SampleChips from "./components/SampleChips";
import Timeline from "./components/Timeline";
import Visualizer from "./components/Visualizer";
import { formatSeconds } from "./format";
import { MAX_PARALLEL } from "./types";
import { useUploader } from "./useUploader";

const STEPS = [
  ["1", "Say hello", "POST /uploads gives us an id"],
  ["2", "Send pieces", "PUT 256 KB chunks with their position"],
  ["3", "Resume", "GET /uploads/id tells us where to continue"],
];

export default function App() {
  const up = useUploader();
  const { stats, items } = up;

  const waiting = items.filter((i) => i.status === "queued").length;
  const finished = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "failed").length;
  const allDone = items.length > 0 && !stats.running && waiting === 0;

  return (
    <>
    <Bubbles />
    <FloatingFolders onFiles={up.addFiles} disabled={stats.running} />
    <div className="page">
      <header className="app-header">
        <h1>Mini Drive</h1>
        <p>Files are cut into pieces, sent side by side, and pick up where they stopped.</p>
      </header>

      <div className="steps">
        {STEPS.map(([n, title, text]) => (
          <div key={n} className="step"><span>{n}</span><div><b>{title}</b><small>{text}</small></div></div>
        ))}
      </div>

      <main className="layout">
        <div className="panel">
          <DropZone onFiles={up.addFiles} disabled={stats.running} />
          <SampleChips onFiles={up.addFiles} disabled={stats.running} />

          <div className="controls">
            <div className="buttons">
              <button className="primary" disabled={stats.running || waiting === 0} onClick={() => up.start(Math.min(MAX_PARALLEL, waiting))}>
                Upload{waiting ? ` ${waiting} file${waiting > 1 ? "s" : ""}` : ""}
              </button>
              <button className="ghost" disabled={!stats.running} onClick={up.togglePause}>
                {up.paused ? "Resume" : "Pause"}
              </button>
              <button className="ghost" disabled={stats.running || items.length === 0} onClick={up.reset}>Clear</button>
            </div>
          </div>

          {allDone && (
            <p className="result" aria-live="polite">
              {finished} of {items.length} uploaded in {formatSeconds(stats.finishedAt - stats.startedAt)}, {stats.lanes} at a time
              {failed ? ` (${failed} failed)` : ""}.
            </p>
          )}

          <FileList items={items} running={stats.running} onRemove={up.remove} />
        </div>

        <Visualizer items={items} speed={up.speed} stats={stats} paused={up.paused} />
      </main>

      <Timeline log={up.log} />
    </div>
    </>
  );
}
