import { Directory, File, Paths } from 'expo-file-system';
import {
  cancelNativeDownload,
  downloadsAvailable,
  finishDownload,
  queryDownload,
  startDownload,
} from '../../modules/map-download';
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

export type DownloadState = 'downloading' | 'waiting' | 'failed';

export interface DownloadStatus {
  state: DownloadState;
  received: number;
  total: number;
}

/**
 * Downloads run in Android's own download service, so they carry on when the person leaves the
 * app or it is closed. A small `<id>.dl` file remembers which download belongs to which map, so a
 * restarted app picks the download up again. Progress is read by polling while any is active.
 */
let installed: InstalledMap[] = [];
let downloads: Record<string, DownloadStatus> = {};
const listeners = new Set<() => void>();
const active = new Map<string, { downloadId: number; entry: OfflineMapEntry }>();
let timer: ReturnType<typeof setInterval> | null = null;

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

const fileNameOf = (id: string) => `${id}.pmtiles`;
const markerOf = (id: string) => new File(folder, `${id}.dl`);

function forget(id: string): void {
  active.delete(id);
  try {
    const marker = markerOf(id);
    if (marker.exists) marker.delete();
  } catch {
    // A leftover marker is checked and removed at the next start.
  }
  if (active.size === 0 && timer) {
    clearInterval(timer);
    timer = null;
  }
}

function complete(id: string, entry: OfflineMapEntry): void {
  const target = new File(folder, fileNameOf(id));
  const moved = finishDownload(fileNameOf(id), target.uri.replace(/^file:\/\//, ''));
  if (!moved) return failed(id, entry);
  new File(folder, `${id}.json`).write(JSON.stringify(entry));
  forget(id);
  setStatus(id, null);
  refreshInstalled();
}

function failed(id: string, entry: OfflineMapEntry): void {
  const received = downloads[id]?.received ?? 0;
  forget(id);
  setStatus(id, { state: 'failed', received, total: entry.bytes });
}

function poll(): void {
  for (const [id, { downloadId, entry }] of active) {
    const status = queryDownload(downloadId);
    if (status.state === 'done') complete(id, entry);
    else if (status.state === 'failed' || status.state === 'missing') failed(id, entry);
    else
      setStatus(id, {
        state: status.state === 'waiting' ? 'waiting' : 'downloading',
        received: status.received,
        total: status.total > 0 ? status.total : entry.bytes,
      });
  }
}

function watch(id: string, downloadId: number, entry: OfflineMapEntry): void {
  active.set(id, { downloadId, entry });
  timer ??= setInterval(poll, 1000);
  poll();
}

/** Picks up downloads started before the app was last closed. */
function resumeKnown(): void {
  try {
    ensureFolder();
    for (const f of folder.list()) {
      if (!(f instanceof File) || !f.name.endsWith('.dl')) continue;
      const id = f.name.replace(/\.dl$/, '');
      void f
        .text()
        .then((text) => {
          const saved = JSON.parse(text) as { downloadId: number; entry: unknown };
          const entry = parseCatalog({ version: 1, maps: [saved.entry] })[0];
          if (entry) watch(id, saved.downloadId, entry);
          else forget(id);
        })
        .catch(() => forget(id));
    }
  } catch {
    // No folder yet: nothing to pick up.
  }
}

refreshInstalled();
if (downloadsAvailable) resumeKnown();

/** Starts downloading a country map. Progress shows through `useDownloads`. */
export function downloadMap(entry: OfflineMapEntry): void {
  if (active.has(entry.id)) return;
  ensureFolder();
  try {
    const downloadId = startDownload(entry.url, fileNameOf(entry.id), entry.name);
    markerOf(entry.id).write(JSON.stringify({ downloadId, entry }));
    setStatus(entry.id, { state: 'downloading', received: 0, total: entry.bytes });
    watch(entry.id, downloadId, entry);
  } catch {
    setStatus(entry.id, { state: 'failed', received: 0, total: entry.bytes });
  }
}

/** Stops a download and throws away what was fetched. */
export function cancelDownload(id: string): void {
  const running = active.get(id);
  if (running) cancelNativeDownload(running.downloadId, fileNameOf(id));
  forget(id);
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
