import { useEffect, useRef, useState } from "react";
import { SAMPLE_MIME, makeSample } from "../samples";

interface Props {
  onFiles: (files: File[]) => void;
  disabled: boolean;
}

export default function DropZone({ onFiles, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [carrying, setCarrying] = useState(false); // a floating folder is being dragged: blink the box

  useEffect(() => {
    const on = () => setCarrying(true);
    const off = () => setCarrying(false);
    window.addEventListener("dragstart", on);
    window.addEventListener("dragend", off);
    window.addEventListener("drop", off);
    return () => {
      window.removeEventListener("dragstart", on);
      window.removeEventListener("dragend", off);
      window.removeEventListener("drop", off);
    };
  }, []);

  const take = (list: FileList | null) => {
    if (list && list.length && !disabled) onFiles([...list]);
  };

  return (
    <div
      className={`drop ${over ? "over" : ""} ${carrying && !over ? "ready" : ""} ${disabled ? "disabled" : ""}`}
      onClick={() => !disabled && input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const folder = e.dataTransfer.getData(SAMPLE_MIME); // a floating folder was dragged in
        const sample = folder ? makeSample(folder) : null;
        if (sample && !disabled) onFiles([sample]);
        else take(e.dataTransfer.files);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !disabled && input.current?.click()}
      aria-label="Drag and drop any files here, or press to choose files"
    >
      <div className="drop-text">
        <svg className="drop-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" />
        </svg>
        <p className="drop-title">{over ? "Release to add" : "Drag and drop any files"}</p>
        <p className="drop-sub">or <span className="link">choose from your computer</span></p>
        <p className="drop-hint"><span className="hint-wide">No file handy? Drag a floating folder in here.</span><span className="hint-narrow">No file handy? Tap a sample below.</span></p>
      </div>
      <input ref={input} type="file" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
