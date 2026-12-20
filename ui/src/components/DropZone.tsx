import { useRef, useState } from "react";

interface Props {
  onFiles: (files: File[]) => void;
  disabled: boolean;
}

export default function DropZone({ onFiles, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = (list: FileList | null) => {
    if (list && list.length && !disabled) onFiles([...list]);
  };

  return (
    <div
      className={`drop ${over ? "over" : ""} ${disabled ? "disabled" : ""}`}
      onClick={() => !disabled && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !disabled && input.current?.click()}
      aria-label="Drop files here or press to choose files"
    >
      <svg className="drop-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" />
      </svg>
      <p className="drop-title">{over ? "Release to add" : "Drop files to upload"}</p>
      <p className="drop-sub">or <span className="link">choose from your computer</span></p>
      <input ref={input} type="file" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
