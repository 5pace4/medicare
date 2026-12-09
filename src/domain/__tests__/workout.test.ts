import {
  acceptFix,
  ascentM,
  buildTrack,
  decodePolyline,
  distanceM,
  encodePolyline,
  haversineM,
  MAX_ACCURACY_M,
  paceSecPerKm,
  projectRoute,
  splits,
  summarize,
  trimRoute,
  toGpx,
  type Fix,
} from '../workout';

const M_PER_DEG_LAT = 111_194.93; // for a sphere of radius 6371 km

/** Fixes heading north from Dhaka: `stepM` metres every `dtS` seconds. */
function walkNorth(
  count: number,
  stepM: number,
  dtS: number,
  startT = 0,
  alt: number | null = null,
) {
  const out: Fix[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      t: startT + i * dtS * 1000,
      lat: 23.8 + (i * stepM) / M_PER_DEG_LAT,
      lon: 90.4,
      accuracy: 5,
      altitude: alt,
    });
  }
  return out;
}

describe('haversineM', () => {
  it('measures a degree of latitude as about 111 km', () => {
    const a = { lat: 0, lon: 0 };
    const b = { lat: 1, lon: 0 };
    expect(haversineM(a, b)).toBeCloseTo(M_PER_DEG_LAT, -1);
  });

  it('is zero for the same place and symmetric', () => {
    const a = { lat: 23.8, lon: 90.4 };
    const b = { lat: 23.81, lon: 90.41 };
    expect(haversineM(a, a)).toBe(0);
    expect(haversineM(a, b)).toBeCloseTo(haversineM(b, a), 6);
  });
});

describe('acceptFix', () => {
  const prev: Fix = { t: 0, lat: 23.8, lon: 90.4, accuracy: 5, altitude: null };

  it('takes the first fix when it is accurate enough', () => {
    expect(acceptFix(null, prev, 'run')).toBe(true);
    expect(acceptFix(null, { ...prev, accuracy: MAX_ACCURACY_M + 1 }, 'run')).toBe(false);
  });

  it('refuses a fix without an accuracy figure, since it cannot be trusted', () => {
    expect(acceptFix(null, { ...prev, accuracy: null }, 'run')).toBe(false);
  });

  it('refuses a fix that is not newer than the last one', () => {
    expect(acceptFix(prev, { ...prev, lat: 23.8001 }, 'run')).toBe(false);
  });

  it('refuses a jump no one on foot could make (GPS glitch)', () => {
    // 500 m in 5 s = 100 m/s
    const jump: Fix = {
      t: 5000,
      lat: 23.8 + 500 / M_PER_DEG_LAT,
      lon: 90.4,
      accuracy: 5,
      altitude: null,
    };
    expect(acceptFix(prev, jump, 'run')).toBe(false);
    expect(acceptFix(prev, jump, 'cycle')).toBe(false);
  });

  it('allows a speed that is fine for cycling but not for walking', () => {
    // 100 m in 10 s = 10 m/s
    const fast: Fix = {
      t: 10_000,
      lat: 23.8 + 100 / M_PER_DEG_LAT,
      lon: 90.4,
      accuracy: 5,
      altitude: null,
    };
    expect(acceptFix(prev, fast, 'walk')).toBe(false);
    expect(acceptFix(prev, fast, 'cycle')).toBe(true);
  });
});

describe('buildTrack', () => {
  it('drops inaccurate fixes and fixes that barely moved (standing jitter)', () => {
    const fixes: Fix[] = [
      ...walkNorth(3, 10, 2),
      { t: 7000, lat: 23.8 + 20.1 / M_PER_DEG_LAT, lon: 90.4, accuracy: 80, altitude: null }, // too inaccurate
      { t: 8000, lat: 23.8 + 20.5 / M_PER_DEG_LAT, lon: 90.4, accuracy: 5, altitude: null }, // 0.5 m: jitter
      { t: 10_000, lat: 23.8 + 30 / M_PER_DEG_LAT, lon: 90.4, accuracy: 5, altitude: null },
    ];
    const track = buildTrack(fixes, 'run');
    expect(track.map((f) => f.t)).toEqual([0, 2000, 4000, 10_000]);
  });

  it('keeps accumulating slow movement until it is a real step', () => {
    // 1 m every 2 s: nothing for the first fixes, then a kept fix every 3 m
    const track = buildTrack(walkNorth(10, 1, 2), 'walk');
    expect(track.length).toBeGreaterThan(2);
    expect(distanceM(track)).toBeGreaterThan(5);
  });
});

describe('distanceM', () => {
  it('adds up the steps of a straight 1 km walk', () => {
    const track = buildTrack(walkNorth(101, 10, 3), 'walk');
    expect(distanceM(track)).toBeCloseTo(1000, 0);
  });

  it('is zero for fewer than two fixes', () => {
    expect(distanceM([])).toBe(0);
    expect(distanceM(walkNorth(1, 10, 3))).toBe(0);
  });
});

describe('paceSecPerKm', () => {
  it('turns a speed into seconds per kilometre', () => {
    expect(paceSecPerKm(1000, 300_000)).toBeCloseTo(300, 6); // 5:00 per km
    expect(paceSecPerKm(0, 60_000)).toBeNull();
    expect(paceSecPerKm(10, 60_000)).toBeNull(); // too short to mean anything
  });
});

describe('splits', () => {
  it('gives one split per full kilometre and a partial last one', () => {
    // 2.5 km at 3 m/s: a kilometre takes 333.3 s
    const track = buildTrack(walkNorth(251, 10, 10 / 3), 'run');
    const s = splits(track);
    expect(s).toHaveLength(3);
    expect(s[0]).toMatchObject({ km: 1, partial: false });
    expect(s[0]!.durationMs).toBeCloseTo(333_333, -3);
    expect(s[1]!.durationMs).toBeCloseTo(333_333, -3);
    expect(s[2]).toMatchObject({ km: 3, partial: true });
    expect(s[2]!.distanceM).toBeCloseTo(500, 0);
  });

  it('is empty for a track shorter than a metre', () => {
    expect(splits([])).toEqual([]);
  });
});

describe('ascentM', () => {
  it('ignores GPS noise under 3 m but counts real climbing', () => {
    const alts = [100, 101.5, 100.5, 102, 101, 103.5, 106, 105, 109, 108, 112];
    const fixes = alts.map((altitude, i) => ({
      t: i * 1000,
      lat: 23.8,
      lon: 90.4,
      accuracy: 5,
      altitude,
    }));
    // 100 -> 103.5 (+3.5), 103.5 -> 106 (+2.5, held), 106 -> 109 (+3), 109 -> 112 (+3)
    expect(ascentM(fixes)).toBeGreaterThanOrEqual(9);
    expect(ascentM(fixes)).toBeLessThanOrEqual(12);
  });

  it('is zero without altitudes', () => {
    expect(ascentM(walkNorth(5, 10, 2))).toBe(0);
  });
});

describe('summarize', () => {
  it('reports distance, moving time, pace and speed', () => {
    const track = buildTrack(walkNorth(101, 10, 3), 'run'); // 1 km in 300 s
    const s = summarize(track, { startedAt: 0, endedAt: 330_000, pausedMs: 30_000 });
    expect(s.distanceM).toBeCloseTo(1000, 0);
    expect(s.elapsedMs).toBe(300_000); // 330 s minus 30 s paused
    expect(s.movingMs).toBeCloseTo(300_000, -3);
    expect(s.avgPaceSecPerKm).toBeCloseTo(300, 0);
    expect(s.avgSpeedKmh).toBeCloseTo(12, 1);
  });

  it('does not count time spent standing as moving', () => {
    const moving = walkNorth(51, 10, 2); // 500 m in 100 s
    const standing: Fix = {
      t: 100_000 + 60_000, // a minute later, 12 m further: 0.2 m/s
      lat: 23.8 + 512 / M_PER_DEG_LAT,
      lon: 90.4,
      accuracy: 5,
      altitude: null,
    };
    const track = buildTrack([...moving, standing], 'run');
    const s = summarize(track, { startedAt: 0, endedAt: 160_000, pausedMs: 0 });
    expect(s.movingMs).toBeLessThan(110_000);
    expect(s.elapsedMs).toBe(160_000);
  });

  it('has no pace for a track that did not go anywhere', () => {
    const s = summarize([], { startedAt: 0, endedAt: 60_000, pausedMs: 0 });
    expect(s).toMatchObject({ distanceM: 0, avgPaceSecPerKm: null, ascentM: 0 });
  });
});

describe('polyline', () => {
  it('round-trips a route to about a tenth of a metre', () => {
    const pts = [
      { lat: 23.810331, lon: 90.412521 },
      { lat: 23.810912, lon: 90.413004 },
      { lat: 23.811577, lon: 90.411899 },
      { lat: -1.234567, lon: -179.999999 },
    ];
    const back = decodePolyline(encodePolyline(pts));
    expect(back).toHaveLength(pts.length);
    pts.forEach((p, i) => {
      expect(back[i]!.lat).toBeCloseTo(p.lat, 6);
      expect(back[i]!.lon).toBeCloseTo(p.lon, 6);
    });
  });

  it('is empty for no points', () => {
    expect(encodePolyline([])).toBe('');
    expect(decodePolyline('')).toEqual([]);
  });
});

describe('projectRoute', () => {
  it('fits the route in the box, keeps its shape and leaves a margin', () => {
    // a route twice as tall (north) as wide (east)
    const pts = [
      { lat: 23.8, lon: 90.4 },
      { lat: 23.802, lon: 90.4 },
      { lat: 23.802, lon: 90.401 },
    ];
    const { points, scale } = projectRoute(pts, 300, 300, 20);
    expect(scale).toBeGreaterThan(0);
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(20 - 1e-6);
    expect(Math.max(...xs)).toBeLessThanOrEqual(280 + 1e-6);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(20 - 1e-6);
    expect(Math.max(...ys)).toBeLessThanOrEqual(280 + 1e-6);
    // north is up: the start (south) has the larger y
    expect(points[0]!.y).toBeGreaterThan(points[1]!.y);
  });

  it('copes with one point or no movement', () => {
    expect(projectRoute([], 100, 100, 10).points).toEqual([]);
    const one = projectRoute([{ lat: 23.8, lon: 90.4 }], 100, 100, 10).points;
    expect(one).toHaveLength(1);
    expect(one[0]!.x).toBeCloseTo(50, 6);
    expect(one[0]!.y).toBeCloseTo(50, 6);
  });
});

describe('toGpx', () => {
  const track = walkNorth(3, 10, 2, Date.UTC(2026, 11, 9, 1, 0, 0), 12.5);

  it('writes a track a GPX reader understands', () => {
    const gpx = toGpx({ name: 'Morning run', sport: 'run', track });
    expect(gpx.startsWith('<?xml')).toBe(true);
    expect(gpx).toContain('<gpx ');
    expect(gpx).toContain('<type>running</type>');
    expect((gpx.match(/<trkpt /g) ?? []).length).toBe(3);
    expect(gpx).toContain('<time>2026-12-09T01:00:00.000Z</time>');
    expect(gpx).toContain('<ele>12.5</ele>');
    expect(gpx).toContain('lat="23.800000" lon="90.400000"');
  });

  it('escapes text in the name', () => {
    const gpx = toGpx({ name: 'Tom & <Jerry>', sport: 'walk', track });
    expect(gpx).toContain('Tom &amp; &lt;Jerry&gt;');
    expect(gpx).not.toContain('<Jerry>');
  });

  it('leaves out the elevation when there is none', () => {
    const gpx = toGpx({ name: 'x', sport: 'cycle', track: walkNorth(2, 10, 2) });
    expect(gpx).not.toContain('<ele>');
    expect(gpx).toContain('<type>cycling</type>');
  });
});

describe('trimRoute', () => {
  const route = walkNorth(101, 10, 5); // 1 km, a point every 10 m

  it('cuts the given distance off both ends', () => {
    const out = trimRoute(route, 200);
    expect(out[0]!.lat).toBeCloseTo(route[20]!.lat, 6);
    expect(out[out.length - 1]!.lat).toBeCloseTo(route[80]!.lat, 6);
    expect(distanceM(out)).toBeGreaterThan(590);
    expect(distanceM(out)).toBeLessThan(610);
  });

  it('returns the route unchanged when the trim is zero', () => {
    expect(trimRoute(route, 0)).toEqual(route);
  });

  it('returns nothing when the route is too short to hide both ends', () => {
    expect(trimRoute(walkNorth(21, 10, 5), 200)).toEqual([]);
  });
});
