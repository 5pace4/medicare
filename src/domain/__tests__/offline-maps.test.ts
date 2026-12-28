import {
  chooseMapKind,
  flagEmoji,
  formatMegabytes,
  groupAvailable,
  hasUpdate,
  packForPosition,
  parseCatalog,
  type OfflineMapEntry,
} from '../offline-maps';

const BD: OfflineMapEntry = {
  id: 'bangladesh',
  name: 'Bangladesh',
  bytes: 250_000_000,
  url: 'https://example.com/bangladesh.pmtiles',
  bounds: [88.0, 20.5, 92.7, 26.7],
  updated: '2026-12',
  maxzoom: 13,
};

describe('parseCatalog', () => {
  it('assumes zoom 13 when an entry does not say', () => {
    const { maxzoom: _omit, ...bare } = BD;
    expect(parseCatalog({ version: 1, maps: [bare] })[0]?.maxzoom).toBe(13);
  });

  it('reads valid entries', () => {
    expect(parseCatalog({ version: 1, maps: [BD] })).toEqual([BD]);
  });

  it('skips entries that are broken, keeps the good ones', () => {
    const broken = { ...BD, id: 'x', bounds: [1, 2, 3] };
    expect(parseCatalog({ version: 1, maps: [broken, BD] })).toEqual([BD]);
  });

  it('refuses a download link that is not https', () => {
    expect(
      parseCatalog({ version: 1, maps: [{ ...BD, url: 'http://example.com/a.pmtiles' }] }),
    ).toEqual([]);
  });

  it('gives nothing for a catalog of an unknown shape', () => {
    expect(parseCatalog(null)).toEqual([]);
    expect(parseCatalog({ version: 2, maps: [BD] })).toEqual([]);
    expect(parseCatalog('nope')).toEqual([]);
  });

  it('refuses ids that could escape the maps folder', () => {
    expect(parseCatalog({ version: 1, maps: [{ ...BD, id: '../evil' }] })).toEqual([]);
  });
});

describe('packForPosition', () => {
  const maps: OfflineMapEntry[] = [
    BD,
    { ...BD, id: 'nepal', name: 'Nepal', bounds: [80, 26.3, 88.3, 30.5] },
  ];

  it('finds the map that covers the position', () => {
    expect(packForPosition(maps, { lat: 23.8, lon: 90.4 })?.id).toBe('bangladesh');
    expect(packForPosition(maps, { lat: 28, lon: 84 })?.id).toBe('nepal');
  });

  it('is null outside every map', () => {
    expect(packForPosition(maps, { lat: 51.5, lon: -0.1 })).toBeNull();
  });
});

describe('formatMegabytes', () => {
  it('rounds to whole megabytes, and shows gigabytes with one decimal', () => {
    expect(formatMegabytes(250_400_000)).toBe('250 MB');
    expect(formatMegabytes(1_540_000_000)).toBe('1.5 GB');
    expect(formatMegabytes(0)).toBe('0 MB');
  });
});

describe('flagEmoji', () => {
  it('builds the flag from the country code', () => {
    expect(flagEmoji('BD')).toBe('\u{1F1E7}\u{1F1E9}');
    expect(flagEmoji('JP')).toBe('\u{1F1EF}\u{1F1F5}');
  });

  it('shows a globe when the code is missing or not valid', () => {
    expect(flagEmoji(undefined)).toBe('\u{1F310}');
    expect(flagEmoji('bd')).toBe('\u{1F310}');
    expect(flagEmoji('XYZ')).toBe('\u{1F310}');
  });
});

describe('hasUpdate', () => {
  it('is true only when the published file is newer', () => {
    expect(hasUpdate({ updated: '2026-12-10' }, { updated: '2027-02-01' })).toBe(true);
    expect(hasUpdate({ updated: '2026-12-10' }, { updated: '2026-12-10' })).toBe(false);
    expect(hasUpdate({ updated: '2027-02-01' }, { updated: '2026-12-10' })).toBe(false);
  });
});

describe('groupAvailable', () => {
  const make = (id: string, name: string, region?: OfflineMapEntry['region']): OfflineMapEntry => ({
    ...BD,
    id,
    name,
    region,
  });
  const list = [
    make('japan', 'Japan', 'asia'),
    make('france', 'France', 'europe'),
    make('bangladesh', 'Bangladesh', 'asia'),
    make('india', 'India', 'asia'),
    make('mars', 'Mars'),
  ];

  it('groups by continent in a fixed order, sorted by name, without a region last', () => {
    const groups = groupAvailable(list, new Set(), '');
    expect(groups.map((g) => g.region)).toEqual(['asia', 'europe', null]);
    expect(groups[0]?.maps.map((m) => m.name)).toEqual(['Bangladesh', 'India', 'Japan']);
  });

  it('leaves out maps already on the phone', () => {
    const groups = groupAvailable(list, new Set(['bangladesh']), '');
    expect(groups[0]?.maps.map((m) => m.id)).toEqual(['india', 'japan']);
  });

  it('filters by what was typed, ignoring case and spaces around it', () => {
    const groups = groupAvailable(list, new Set(), '  IN ');
    expect(groups.flatMap((g) => g.maps.map((m) => m.id))).toEqual(['india']);
  });

  it('returns nothing when nothing matches', () => {
    expect(groupAvailable(list, new Set(), 'zzz')).toEqual([]);
  });
});

describe('chooseMapKind', () => {
  it('prefers the detailed online map when allowed and connected', () => {
    expect(chooseMapKind({ allowOnline: true, connected: true, hasDownloaded: true })).toBe(
      'online',
    );
    expect(chooseMapKind({ allowOnline: true, connected: true, hasDownloaded: false })).toBe(
      'online',
    );
  });

  it('uses the downloaded map when there is no connection', () => {
    expect(chooseMapKind({ allowOnline: true, connected: false, hasDownloaded: true })).toBe(
      'offline',
    );
  });

  it('never goes online when the person has not allowed it', () => {
    expect(chooseMapKind({ allowOnline: false, connected: true, hasDownloaded: true })).toBe(
      'offline',
    );
    expect(chooseMapKind({ allowOnline: false, connected: true, hasDownloaded: false })).toBe(
      'none',
    );
  });

  it('shows no map when nothing can draw one', () => {
    expect(chooseMapKind({ allowOnline: true, connected: false, hasDownloaded: false })).toBe(
      'none',
    );
  });
});
