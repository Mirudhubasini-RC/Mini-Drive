import { formatBytes } from "../format";
import type { Item } from "../types";

interface Props {
  items: Item[];
  running: boolean;
  onRemove: (id: number) => void;
}

const LABEL: Record<Item["status"], string> = {
  queued: "Waiting in line",
  uploading: "Uploading",
  retrying: "Connection lost, retrying",
  done: "Uploaded",
  failed: "Failed",
};

function ext(name: string) {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(dot + 1) : "file").slice(0, 4).toUpperCase();
}

export default function FileList({ items, running, onRemove }: Props) {
  if (!items.length) return null;
  return (
    <ul className="files">
      {items.map((it) => {
        const pct = it.file.size ? Math.round((100 * it.sent) / it.file.size) : it.status === "done" ? 100 : 0;
        return (
          <li key={it.id} className={`file is-${it.status}`}>
            <span className="badge">{ext(it.file.name)}</span>
            <div className="meta">
              <div className="file-head">
                <span className="name" title={it.file.name}>{it.file.name}</span>
                <span className="size">{formatBytes(it.file.size)}</span>
              </div>
              <div className="bar"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
              <div className="sub">
                {LABEL[it.status]}
                {it.lane !== null && ` · Lane ${it.lane + 1}`}
                {(it.status === "uploading" || it.status === "retrying") && ` · ${pct}%`}
              </div>
            </div>
            {!running && it.status !== "done" ? (
              <button className="x" onClick={() => onRemove(it.id)} aria-label={`Remove ${it.file.name}`}>×</button>
            ) : (
              <span className="tick">{it.status === "done" ? "Done" : ""}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
