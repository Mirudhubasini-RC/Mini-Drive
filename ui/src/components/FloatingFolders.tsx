import { useState } from "react";
import type { CSSProperties } from "react";
import { formatBytes } from "../format";
import { SAMPLES, SAMPLE_MIME, makeSample } from "../samples";
import { theme } from "../theme";

interface Props {
  onFiles: (files: File[]) => void;
  disabled: boolean;
}

// Blue Mac folders drifting over the whole page. Drag one into the drop box (or click it)
// to add a sample file, so the uploader can be tried without any real file at hand.
// Folders drift up and down the empty space on either side of the page, never over the content.
// side: which margin, top: start height (% of screen), x: sway as a fraction of the margin width,
// y: how far each leg travels (vh), size in px.
const FOLDERS = [
  { name: "Documents", side: "left", top: 10, size: 64, x: [0.12, -0.1, 0.08], y: [14, 28, 8], r: [-6, 5, -3], dur: 38, delay: 0 },
  { name: "Projects", side: "left", top: 40, size: 56, x: [-0.1, 0.12, -0.06], y: [-12, 16, -22], r: [4, -6, 5], dur: 36, delay: 2 },
  { name: "Movies", side: "left", top: 68, size: 66, x: [0.1, -0.12, 0.06], y: [-16, -30, 4], r: [6, -5, 3], dur: 47, delay: 9 },
  { name: "Photos", side: "right", top: 8, size: 60, x: [-0.1, 0.1, -0.12], y: [12, 26, 6], r: [5, -6, 4], dur: 44, delay: 6 },
  { name: "Downloads", side: "right", top: 38, size: 56, x: [0.12, -0.08, 0.1], y: [16, -14, 24], r: [-4, 7, -5], dur: 43, delay: 12 },
  { name: "Music", side: "right", top: 66, size: 66, x: [-0.12, 0.1, -0.08], y: [-14, 8, -26], r: [-5, 7, -4], dur: 41, delay: 3 },
] as const;

export function FolderIcon({ size, id }: { size: number; id: string }) {
  return (
    <svg className="folder-icon" width={size} height={size * 0.82} viewBox="0 0 64 52" aria-hidden="true">
      <defs>
        <linearGradient id={`front-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.color.folderFront} />
          <stop offset="1" stopColor={theme.color.folderFrontLow} />
        </linearGradient>
      </defs>
      <path d="M4 8a4 4 0 0 1 4-4h14l6 6h28a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill={theme.color.folderBack} />
      <rect x="8" y="12" width="48" height="8" rx="2" fill="#fff" opacity=".9" />
      <path d="M4 20a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill={`url(#front-${id})`} />
    </svg>
  );
}

export default function FloatingFolders({ onFiles, disabled }: Props) {
  const [tried, setTried] = useState(false); // the blue blinking hint stops after the first use

  const add = (name: string) => {
    setTried(true);
    const file = makeSample(name);
    if (file && !disabled) onFiles([file]);
  };

  return (
    <div className="folders">
      {FOLDERS.map((f) => {
        const s = SAMPLES[f.name];
        return (
          <div
            key={f.name}
            className={`folder ${tried ? "" : "invite"}`}
            role="button"
            tabIndex={0}
            aria-disabled={disabled}
            draggable={!disabled}
            onClick={() => add(f.name)}
            onKeyDown={(e) => e.key === "Enter" && add(f.name)}
            onDragStart={(e) => {
              setTried(true);
              e.dataTransfer.setData(SAMPLE_MIME, f.name);
              e.dataTransfer.setData("text/plain", f.name);
              e.dataTransfer.effectAllowed = "copy";
            }}
            style={{
              [f.side]: `calc(var(--gutter) * 0.5 - ${f.size / 2}px)`, top: `${f.top}%`,
              "--x1": `calc(var(--gutter) * ${f.x[0]})`, "--y1": `${f.y[0]}vh`, "--r1": `${f.r[0]}deg`,
              "--x2": `calc(var(--gutter) * ${f.x[1]})`, "--y2": `${f.y[1]}vh`, "--r2": `${f.r[1]}deg`,
              "--x3": `calc(var(--gutter) * ${f.x[2]})`, "--y3": `${f.y[2]}vh`, "--r3": `${f.r[2]}deg`,
              animationDuration: `${f.dur}s`, animationDelay: `-${f.delay}s`,
            } as CSSProperties}
          >
            <span className="tip">Drag me into the drop box<b>{s.file} · {formatBytes(s.size)}</b></span>
            <div className="folder-art"><FolderIcon size={f.size} id={f.name} /></div>
            <span>{f.name}</span>
            <small>{formatBytes(s.size)}</small>
          </div>
        );
      })}
    </div>
  );
}
