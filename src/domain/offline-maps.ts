import { z } from 'zod';

import type { LatLon } from './workout';

/**
 * The list of downloadable country maps: a small JSON file next to the map files. Anything that
 * does not look right is dropped, so a bad entry can never break the list or write outside the
 * maps folder.
 */
export const REGIONS = [
  'africa',
  'asia',
  'europe',
  'north-america',
  'south-america',
  'oceania',
] as const;
export type MapRegion = (typeof REGIONS)[number];

const entry = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(80),
  bytes: z.number().int().positive(),
  url: z.string().url().startsWith('https://'),
  /** west, south, east, north in degrees */
  bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  updated: z.string().max(20),
  /** ISO 3166-1 alpha-2 code, used to show the country's flag. */
  iso: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  /** Continent, used to group a long list. */
  region: z.enum(REGIONS).optional(),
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

/** The country's flag as an emoji (two regional-indicator letters); a globe when the code is unknown. */
export function flagEmoji(iso: string | undefined): string {
  if (!iso || !/^[A-Z]{2}$/.test(iso)) return '\u{1F310}';
  return String.fromCodePoint(...[...iso].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** A newer file has been published for a map that is already on the phone. */
export function hasUpdate(onPhone: { updated: string }, published: { updated: string }): boolean {
  return published.updated > onPhone.updated;
}

export interface MapGroup {
  /** null = no region given. */
  region: MapRegion | null;
  maps: OfflineMapEntry[];
}

/**
 * The available (not yet downloaded) maps matching the search, sorted by name and grouped by
 * continent in a fixed order, so a long list stays easy to scan. Maps without a region come last.
 */
export function groupAvailable(
  maps: readonly OfflineMapEntry[],
  onPhoneIds: ReadonlySet<string>,
  query: string,
): MapGroup[] {
  const q = query.trim().toLowerCase();
  const wanted = maps
    .filter((m) => !onPhoneIds.has(m.id) && (q === '' || m.name.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const groups: MapGroup[] = [];
  for (const region of [...REGIONS, null]) {
    const inRegion = wanted.filter((m) => (m.region ?? null) === region);
    if (inRegion.length > 0) groups.push({ region, maps: inRegion });
  }
  return groups;
}

export type MapKind = 'online' | 'offline' | 'none';

/**
 * Which map to draw. The online map has more detail than a downloaded one (which stops at zoom
 * 13), so it wins whenever the person allows it and the phone is connected; otherwise a downloaded
 * country that covers the place is used, which never needs a signal; otherwise no map.
 */
export function chooseMapKind(input: {
  allowOnline: boolean;
  connected: boolean;
  hasDownloaded: boolean;
}): MapKind {
  if (input.allowOnline && input.connected) return 'online';
  return input.hasDownloaded ? 'offline' : 'none';
}
