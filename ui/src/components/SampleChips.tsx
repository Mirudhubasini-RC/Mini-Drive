import { formatBytes } from "../format";
import { SAMPLES, makeSample } from "../samples";
import { FolderIcon } from "./FloatingFolders";

interface Props {
  onFiles: (files: File[]) => void;
  disabled: boolean;
}

/** Tap-to-add sample files. Shown on narrow screens, where there is no room for the floating folders. */
export default function SampleChips({ onFiles, disabled }: Props) {
  return (
    <div className="samples">
      <span className="samples-label">Try a sample file</span>
      <div className="samples-row">
        {Object.entries(SAMPLES).map(([folder, s]) => (
          <button
            key={folder}
            type="button"
            className="chip"
            disabled={disabled}
            onClick={() => { const file = makeSample(folder); if (file) onFiles([file]); }}
          >
            <FolderIcon size={22} id={`chip-${folder}`} />
            <span>{s.file}</span>
            <small>{formatBytes(s.size)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
