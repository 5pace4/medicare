import { requireNativeModule } from 'expo';

export type NativeDownloadState = 'running' | 'waiting' | 'failed' | 'done' | 'missing';

export interface NativeDownloadStatus {
  state: NativeDownloadState;
  received: number;
  total: number;
}

interface MapDownloadNative {
  start(url: string, fileName: string, title: string): number;
  query(id: number): NativeDownloadStatus;
  cancel(id: number, fileName: string): void;
  finish(fileName: string, destination: string): boolean;
}

let native: MapDownloadNative | null = null;
try {
  native = requireNativeModule<MapDownloadNative>('MapDownload');
} catch {
  // Not available (unit tests, non-Android).
}

/** True when the phone's own download service can be used. */
export const downloadsAvailable = native !== null;

export function startDownload(url: string, fileName: string, title: string): number {
  if (!native) throw new Error('downloads unavailable');
  return native.start(url, fileName, title);
}

export function queryDownload(id: number): NativeDownloadStatus {
  if (!native) return { state: 'missing', received: 0, total: 0 };
  try {
    return native.query(id);
  } catch {
    return { state: 'missing', received: 0, total: 0 };
  }
}

export function cancelNativeDownload(id: number, fileName: string): void {
  try {
    native?.cancel(id, fileName);
  } catch {
    // Already gone.
  }
}

/** Moves the finished file to `destination` (plain path). */
export function finishDownload(fileName: string, destination: string): boolean {
  return native?.finish(fileName, destination) ?? false;
}
