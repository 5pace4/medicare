import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import { parseCatalog, type OfflineMapEntry } from '@/domain/offline-maps';

/**
 * Country maps for the workout map, downloaded once and kept in the app's own storage. The files
 * are made from OpenStreetMap data and published as release files of the project's repository;
 * `index.json` next to them lists what exists, so a country can be added without an app update.
 * This and the optional online map are the only places the app uses the internet.
 */
export const CATALOG_URL = 'https://github.com/5pace4/medicare/releases/download/maps/index.json';

const folder = new Directory(Paths.document, 'maps');

function ensureFolder(): void {
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
}

export interface InstalledMap {
  id: string;
  bytes: number;
  /** The file path without the scheme, as the map engine wants it. */
  path: string;
  /** What the catalog said about it when it was downloaded (name, bounds). */
  entry: OfflineMapEntry;
}

/** The maps on this phone. Each has a small `<id>.json` beside it holding its catalog entry. */
async function readInstalled(): Promise<InstalledMap[]> {
  try {
    ensureFolder();
    const found: InstalledMap[] = [];
    for (const f of folder.list()) {
      if (!(f instanceof File) || !f.name.endsWith('.pmtiles')) continue;
      const id = f.name.replace(/\.pmtiles$/, '');
      try {
        const info = new File(folder, `${id}.json`);
        const entry = parseCatalog({ version: 1, maps: [JSON.parse(await info.text())] })[0];
        if (entry)
          found.push({ id, bytes: f.size ?? 0, path: f.uri.replace(/^file:\/\//, ''), entry });
      } catch {
        // A map without its info file cannot be placed on the map, so it is ignored.
      }
    }
    return found;
  } catch {
    return [];
  }
}

export async function fetchCatalog(): Promise<OfflineMapEntry[]> {
  const response = await fetch(CATALOG_URL, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`catalog ${response.status}`);
  return parseCatalog(await response.json());
}

export type DownloadState = 'downloading' | 'paused' | 'failed';

export interface DownloadStatus {
  state: DownloadState;
  received: number;
  total: number;
}

// One small store so a download keeps going, and keeps showing, when the person leaves the screen.
let installed: InstalledMap[] = [];
let downloads: Record<string, DownloadStatus> = {};
const listeners = new Set<() => void>();
const tasks = new Map<string, ReturnType<typeof File.createDownloadTask>>();

function publish(): void {
  for (const l of listeners) l();
}

function setStatus(id: string, status: DownloadStatus | null): void {
  const next = { ...downloads };
  if (status) next[id] = status;
  else delete next[id];
  downloads = next;
  publish();
}

function refreshInstalled(): void {
  void readInstalled().then((found) => {
    installed = found;
    publish();
  });
}

refreshInstalled();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function useInstalledMaps(): InstalledMap[] {
  return useSyncExternalStore(subscribe, () => installed);
}

export function useDownloads(): Record<string, DownloadStatus> {
  return useSyncExternalStore(subscribe, () => downloads);
}

function partFile(id: string): File {
  return new File(folder, `${id}.pmtiles.part`);
}

function finish(entry: OfflineMapEntry): void {
  const part = partFile(entry.id);
  const target = new File(folder, `${entry.id}.pmtiles`);
  if (target.exists) target.delete();
  part.move(target);
  new File(folder, `${entry.id}.json`).write(JSON.stringify(entry));
  tasks.delete(entry.id);
  setStatus(entry.id, null);
  refreshInstalled();
}

function fail(entry: OfflineMapEntry, received: number): void {
  tasks.delete(entry.id);
  setStatus(entry.id, { state: 'failed', received, total: entry.bytes });
}

/** Starts downloading a country map. Progress shows through `useDownloads`. */
export function downloadMap(entry: OfflineMapEntry): void {
  if (tasks.has(entry.id)) return;
  ensureFolder();
  const part = partFile(entry.id);
  if (part.exists) part.delete();
  let received = 0;
  const task = File.createDownloadTask(entry.url, part, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      received = bytesWritten;
      setStatus(entry.id, {
        state: 'downloading',
        received: bytesWritten,
        total: totalBytes > 0 ? totalBytes : entry.bytes,
      });
    },
  });
  tasks.set(entry.id, task);
  setStatus(entry.id, { state: 'downloading', received: 0, total: entry.bytes });
  void task
    .downloadAsync()
    .then((file) => {
      if (file) finish(entry);
      else setStatus(entry.id, { state: 'paused', received, total: entry.bytes });
    })
    .catch(() => fail(entry, received));
}

export function pauseDownload(id: string): void {
  tasks.get(id)?.pause();
}

export function resumeDownload(entry: OfflineMapEntry): void {
  const task = tasks.get(entry.id);
  if (!task) return downloadMap(entry);
  setStatus(entry.id, {
    state: 'downloading',
    received: downloads[entry.id]?.received ?? 0,
    total: entry.bytes,
  });
  void task
    .resumeAsync()
    .then((file) => {
      if (file) finish(entry);
    })
    .catch(() => fail(entry, downloads[entry.id]?.received ?? 0));
}

/** Stops a download and throws away what was fetched. */
export function cancelDownload(id: string): void {
  tasks.get(id)?.cancel();
  tasks.delete(id);
  try {
    const part = partFile(id);
    if (part.exists) part.delete();
  } catch {
    // Best effort: a leftover partial file is replaced by the next download.
  }
  setStatus(id, null);
}

export function deleteMap(id: string): void {
  try {
    for (const name of [`${id}.pmtiles`, `${id}.json`]) {
      const file = new File(folder, name);
      if (file.exists) file.delete();
    }
  } finally {
    refreshInstalled();
  }
}
