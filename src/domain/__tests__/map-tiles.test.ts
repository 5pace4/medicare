import {
  MAX_ZOOM,
  MIN_ZOOM,
  TILE_SIZE,
  fitView,
  panView,
  tileUrl,
  toScreen,
  viewAround,
  visibleTiles,
  zoomView,
  worldPx,
} from '../map-tiles';

describe('worldPx', () => {
  it('puts the origin of the map at the top-left and the equator/meridian in the middle', () => {
    const world = TILE_SIZE * 2 ** 3;
    const mid = worldPx({ lat: 0, lon: 0 }, 3);
    expect(mid.x).toBeCloseTo(world / 2, 5);
    expect(mid.y).toBeCloseTo(world / 2, 5);
    expect(worldPx({ lat: 0, lon: -180 }, 3).x).toBeCloseTo(0, 5);
  });

  it('puts places further north higher up (smaller y)', () => {
    expect(worldPx({ lat: 24, lon: 90 }, 10).y).toBeLessThan(worldPx({ lat: 23, lon: 90 }, 10).y);
  });

  it('doubles every pixel coordinate with each zoom level', () => {
    const a = worldPx({ lat: 23.8, lon: 90.4 }, 10);
    const b = worldPx({ lat: 23.8, lon: 90.4 }, 11);
    expect(b.x).toBeCloseTo(a.x * 2, 4);
    expect(b.y).toBeCloseTo(a.y * 2, 4);
  });
});

describe('fitView', () => {
  const route = [
    { lat: 23.8, lon: 90.4 },
    { lat: 23.81, lon: 90.41 },
  ];

  it('picks the closest zoom at which the whole route fits inside the padding', () => {
    const view = fitView(route, 400, 300, 24, 19);
    const pts = route.map((p) => toScreen(p, view));
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(24 - 0.5);
      expect(p.x).toBeLessThanOrEqual(400 - 24 + 0.5);
      expect(p.y).toBeGreaterThanOrEqual(24 - 0.5);
      expect(p.y).toBeLessThanOrEqual(300 - 24 + 0.5);
    }
    // One zoom closer would not fit.
    const tighter = { ...view, zoom: view.zoom + 1 };
    const a = worldPx(route[0]!, tighter.zoom);
    const b = worldPx(route[1]!, tighter.zoom);
    expect(Math.abs(a.x - b.x) > 400 - 48 || Math.abs(a.y - b.y) > 300 - 48).toBe(true);
  });

  it('centres the route in the box', () => {
    const view = fitView(route, 400, 300, 24, 19);
    const [a, b] = route.map((p) => toScreen(p, view)) as [
      { x: number; y: number },
      { x: number; y: number },
    ];
    expect((a.x + b.x) / 2).toBeCloseTo(200, 0);
    expect((a.y + b.y) / 2).toBeCloseTo(150, 0);
  });

  it('does not zoom past the maximum for a single point', () => {
    const view = fitView([route[0]!], 400, 300, 24, 16);
    expect(view.zoom).toBe(16);
    const p = toScreen(route[0]!, view);
    expect(p.x).toBeCloseTo(200, 0);
    expect(p.y).toBeCloseTo(150, 0);
  });

  it('keeps north up: a point further north is higher on screen', () => {
    const view = fitView(route, 400, 300, 24, 19);
    expect(toScreen(route[1]!, view).y).toBeLessThan(toScreen(route[0]!, view).y);
  });
});

describe('viewAround', () => {
  it('puts the centre point in the middle of the box', () => {
    const c = { lat: 23.8, lon: 90.4 };
    const p = toScreen(c, viewAround(c, 16, 400, 300));
    expect(p.x).toBeCloseTo(200, 3);
    expect(p.y).toBeCloseTo(150, 3);
  });
});

describe('visibleTiles', () => {
  it('covers the whole box with tiles and places them at the right screen offsets', () => {
    const view = viewAround({ lat: 23.8, lon: 90.4 }, 15, 400, 300);
    const tiles = visibleTiles(view, 400, 300);
    expect(tiles.length).toBeGreaterThanOrEqual(6);
    expect(Math.min(...tiles.map((t) => t.left))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((t) => t.left + TILE_SIZE))).toBeGreaterThanOrEqual(400);
    expect(Math.min(...tiles.map((t) => t.top))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((t) => t.top + TILE_SIZE))).toBeGreaterThanOrEqual(300);
    expect(new Set(tiles.map((t) => `${t.x}/${t.y}`)).size).toBe(tiles.length);
    for (const t of tiles) expect(t.z).toBe(15);
  });

  it('skips tiles above the top or below the bottom of the world', () => {
    const view = viewAround({ lat: 85, lon: 0 }, 2, 800, 800);
    const tiles = visibleTiles(view, 800, 800);
    for (const t of tiles) {
      expect(t.y).toBeGreaterThanOrEqual(0);
      expect(t.y).toBeLessThan(2 ** 2);
    }
  });

  it('wraps tile columns around the date line', () => {
    const view = viewAround({ lat: 0, lon: 179.9 }, 3, 800, 400);
    const tiles = visibleTiles(view, 800, 400);
    for (const t of tiles) {
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x).toBeLessThan(2 ** 3);
    }
  });
});

describe('tileUrl', () => {
  it('fills in the template', () => {
    expect(tileUrl('https://t.example/{z}/{x}/{y}.png', { z: 5, x: 3, y: 9 })).toBe(
      'https://t.example/5/3/9.png',
    );
  });
});

describe('panView', () => {
  it('drags the map: the finger moves right, the map content moves right', () => {
    const c = { lat: 23.8, lon: 90.4 };
    const view = viewAround(c, 16, 400, 300);
    const moved = panView(view, 30, -20);
    const before = toScreen(c, view);
    const after = toScreen(c, moved);
    expect(after.x - before.x).toBeCloseTo(30, 5);
    expect(after.y - before.y).toBeCloseTo(-20, 5);
  });
});

describe('zoomView', () => {
  const c = { lat: 23.8, lon: 90.4 };

  it('keeps the point at the middle of the box in the middle', () => {
    const view = viewAround(c, 16, 400, 300);
    const zoomed = zoomView(view, 1, 400, 300);
    expect(zoomed.zoom).toBe(17);
    const p = toScreen(c, zoomed);
    expect(p.x).toBeCloseTo(200, 3);
    expect(p.y).toBeCloseTo(150, 3);
  });

  it('keeps the point under a chosen finger position fixed', () => {
    const view = viewAround(c, 16, 400, 300);
    const focus = { x: 320, y: 80 };
    const ground = { lat: 23.8003, lon: 90.4004 };
    const before = toScreen(ground, view);
    const zoomed = zoomView(view, 1, 400, 300, before);
    const after = toScreen(ground, zoomed);
    expect(after.x).toBeCloseTo(before.x, 3);
    expect(after.y).toBeCloseTo(before.y, 3);
    expect(focus.x).toBe(320);
  });

  it('zooms out as well, and stops at the limits', () => {
    const view = viewAround(c, 16, 400, 300);
    expect(zoomView(view, -2, 400, 300).zoom).toBe(14);
    expect(zoomView(viewAround(c, MAX_ZOOM, 400, 300), 1, 400, 300).zoom).toBe(MAX_ZOOM);
    expect(zoomView(viewAround(c, MIN_ZOOM, 400, 300), -1, 400, 300).zoom).toBe(MIN_ZOOM);
  });
});
