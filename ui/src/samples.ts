// Drag-and-drop passes the folder's name under this key
export const SAMPLE_MIME = "application/x-mini-drive-sample";

const KB = 1024, MB = KB * KB;

// What each floating folder stands for. These are blank files made in the browser, just
// enough to have something to send. None is over 12 chunks (3 MB), so every one finishes in
// a few seconds and fits in the chunk grid.
export const SAMPLES: Record<string, { file: string; type: string; size: number }> = {
  Documents: { file: "Notes.txt", type: "text/plain", size: 10 * KB },
  Projects: { file: "Budget.xlsx", type: "application/vnd.ms-excel", size: 340 * KB },
  Music: { file: "Song.mp3", type: "audio/mpeg", size: 900 * KB },
  Downloads: { file: "Photos.zip", type: "application/zip", size: 1.5 * MB },
  Photos: { file: "Holiday.jpg", type: "image/jpeg", size: 2.2 * MB },
  Movies: { file: "Trip.mp4", type: "video/mp4", size: 3 * MB },
};

export function makeSample(folder: string): File | null {
  const s = SAMPLES[folder];
  return s ? new File([new Uint8Array(Math.round(s.size))], s.file, { type: s.type }) : null;
}
