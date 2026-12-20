// How many files travel at the same time
export const MAX_PARALLEL = 3;

export const CHUNK = 256 * 1024; // 256 KiB per piece, same as the old page

export type Status = "queued" | "uploading" | "retrying" | "done" | "failed";

// One value per chunk of a file
export const PENDING = 0;
export const INFLIGHT = 1;
export const DONE = 2;

export interface Item {
  id: number;
  file: File;
  status: Status;
  sent: number; // bytes the server has confirmed
  chunks: Uint8Array; // PENDING / INFLIGHT / DONE for every chunk
  lane: number | null; // which worker is handling it right now
}

export interface LogLine {
  id: number;
  time: number;
  lane: number;
  kind: "info" | "ok" | "warn";
  text?: string; // a plain note (start, pause, finish)
  file?: string;
  method?: "POST" | "PUT" | "GET"; // set when this is a request + reply pair
  req?: string;
  res?: string;
}

export interface Stats {
  bytes: number;
  chunks: number;
  retries: number;
  startedAt: number;
  finishedAt: number;
  running: boolean;
  lanes: number;
}
