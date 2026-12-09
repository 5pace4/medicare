import { Directory, File, Paths } from 'expo-file-system';

import { tileUrl } from '@/domain/map-tiles';

import { TILE_URL, TILE_USER_AGENT } from './map-config';

/**
 * Map pictures the person has already seen are kept on the phone, so the map still shows there
 * with no connection. Nothing is downloaded in bulk: only the tiles on screen and a thin ring
 * around them, which also spares the map service repeat requests. The cache is capped and the
 * oldest tiles go first.
 */
const MAX_BYTES = 60 * 1024 * 1024;
const KEEP_AFTER_TRIM = 0.8;
const MAX_PARALLEL = 4;

export interface TileId {
  z: number;
  x: number;
  y: number;
}

const folder = new Directory(Paths.document, 'map-tiles');
let ready = false;
let trimmed = false;

function ensureFolder(): void {
  if (ready) return;
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  ready = true;
}

function fileOf(tile: TileId): File {
  return new File(folder, `${tile.z}-${tile.x}-${tile.y}.png`);
}

/** The local file of a tile already on the phone, or null. */
export function cachedTileUri(tile: TileId): string | null {
  try {
    ensureFolder();
    const file = fileOf(tile);
    return file.exists && (file.size ?? 0) > 0 ? file.uri : null;
  } catch {
    return null;
  }
}

/** Removes the oldest tiles once the cache is over its cap. Runs once per app start. */
function trimOnce(): void {
  if (trimmed) return;
  trimmed = true;
  try {
    const files = folder
      .list()
      .filter((entry): entry is File => entry instanceof File)
      .map((file) => ({ file, size: file.size ?? 0, time: file.modificationTime ?? 0 }));
    let total = files.reduce((sum, f) => sum + f.size, 0);
    if (total <= MAX_BYTES) return;
    files.sort((a, b) => a.time - b.time);
    for (const f of files) {
      if (total <= MAX_BYTES * KEEP_AFTER_TRIM) break;
      f.file.delete();
      total -= f.size;
    }
  } catch {
    // Best effort: a cache that cannot be trimmed is still a working cache.
  }
}

const inFlight = new Map<string, Promise<string | null>>();
const waiting: (() => void)[] = [];
let running = 0;

function slot(): Promise<void> {
  if (running < MAX_PARALLEL) {
    running++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waiting.push(resolve));
}

function release(): void {
  const next = waiting.shift();
  if (next) next();
  else running--;
}

/**
 * The local file of a tile, downloading it first when it is not on the phone yet. Null when there
 * is no connection (or the service refused), so the caller can leave that square empty.
 */
export function fetchTile(tile: TileId): Promise<string | null> {
  const cached = cachedTileUri(tile);
  if (cached) return Promise.resolve(cached);
  const key = `${tile.z}/${tile.x}/${tile.y}`;
  const pending = inFlight.get(key);
  if (pending) return pending;
  const job = (async () => {
    await slot();
    try {
      ensureFolder();
      trimOnce();
      const saved = await File.downloadFileAsync(tileUrl(TILE_URL, tile), fileOf(tile), {
        headers: { 'User-Agent': TILE_USER_AGENT },
      });
      return saved.uri;
    } catch {
      return null;
    } finally {
      release();
      inFlight.delete(key);
    }
  })();
  inFlight.set(key, job);
  return job;
}

/** Quietly stores tiles near the ones on screen, so they are there if the signal drops. */
export function prefetchTiles(tiles: readonly TileId[]): void {
  for (const tile of tiles) {
    if (!cachedTileUri(tile)) void fetchTile(tile);
  }
}
