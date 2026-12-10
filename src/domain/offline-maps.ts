import { z } from 'zod';

import type { LatLon } from './workout';

/**
 * The list of downloadable country maps: a small JSON file next to the map files. Anything that
 * does not look right is dropped, so a bad entry can never break the list or write outside the
 * maps folder.
 */
const entry = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(80),
  bytes: z.number().int().positive(),
  url: z.string().url().startsWith('https://'),
  /** west, south, east, north in degrees */
  bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  updated: z.string().max(20),
  /** Deepest zoom stored in the file; closer views scale these tiles up. */
  maxzoom: z.number().int().min(0).max(14).default(13),
});

export type OfflineMapEntry = z.infer<typeof entry>;

const catalog = z.object({ version: z.literal(1), maps: z.array(z.unknown()) });

export function parseCatalog(json: unknown): OfflineMapEntry[] {
  const parsed = catalog.safeParse(json);
  if (!parsed.success) return [];
  const out: OfflineMapEntry[] = [];
  for (const item of parsed.data.maps) {
    const one = entry.safeParse(item);
    if (one.success) out.push(one.data);
  }
  return out;
}

/** The map that covers a position, if any (the first match when countries overlap at a border). */
export function packForPosition<T extends { bounds: readonly [number, number, number, number] }>(
  maps: readonly T[],
  p: LatLon,
): T | null {
  return (
    maps.find(
      ({ bounds: [west, south, east, north] }) =>
        p.lon >= west && p.lon <= east && p.lat >= south && p.lat <= north,
    ) ?? null
  );
}

export function formatMegabytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
  return `${Math.round(bytes / 1_000_000)} MB`;
}
