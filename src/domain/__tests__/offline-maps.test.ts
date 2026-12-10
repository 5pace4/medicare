import {
  formatMegabytes,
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
