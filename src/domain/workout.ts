/**
 * Walk, run and cycle tracking: what to do with the stream of GPS fixes. Pure (no React Native),
 * so every rule here is tested without leaving the desk. The recorder only collects fixes; this
 * file decides which ones to trust and turns them into distance, time, pace and splits.
 *
 * Accuracy rules, in one place:
 * - a fix without an accuracy figure, or worse than MAX_ACCURACY_M, is not used;
 * - a fix that implies a speed nobody could reach on that sport is a GPS glitch and is dropped;
 * - a fix closer than MIN_STEP_M to the last kept fix is standing-still jitter and is dropped, but
 *   slow real movement still adds up because the comparison is with the last *kept* fix.
 */

export const SPORTS = ['walk', 'run', 'cycle'] as const;
export type Sport = (typeof SPORTS)[number];

/** One GPS reading. `t` is a UTC instant in epoch ms. */
export interface Fix {
  t: number;
  lat: number;
  lon: number;
  /** Horizontal accuracy radius in metres, as the phone reports it. */
  accuracy: number | null;
  altitude: number | null;
}

export interface LatLon {
  lat: number;
  lon: number;
}

/** Fixes less accurate than this are not trusted. Tall buildings in a city often give 15 to 30 m. */
export const MAX_ACCURACY_M = 25;
/** Movement smaller than this since the last kept fix is treated as GPS wobble. */
export const MIN_STEP_M = 3;
/** The fastest believable speed for each sport, in m/s. A faster jump is a glitch. */
export const MAX_SPEED_MS: Record<Sport, number> = { walk: 4, run: 9, cycle: 25 };
/** Below this speed a stretch counts as standing, not moving (m/s). */
export const STOP_SPEED_MS = 0.5;
/** Altitude changes smaller than this are noise, not climbing (m). */
export const ASCENT_HYSTERESIS_M = 3;
/** Pace figures are meaningless for tracks shorter than this (m). */
export const MIN_PACE_DISTANCE_M = 50;

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres between two points. */
export function haversineM(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Whether a fix can be trusted, given the last fix that was kept (null for the first one). */
export function acceptFix(prev: Fix | null, next: Fix, sport: Sport): boolean {
  if (next.accuracy === null || next.accuracy > MAX_ACCURACY_M) return false;
  if (prev === null) return true;
  const dt = (next.t - prev.t) / 1000;
  if (dt <= 0) return false;
  return haversineM(prev, next) / dt <= MAX_SPEED_MS[sport];
}

/** The fixes worth keeping, in order. Feed it the raw stream. */
export function buildTrack(fixes: readonly Fix[], sport: Sport): Fix[] {
  const kept: Fix[] = [];
  for (const fix of fixes) {
    const last = kept[kept.length - 1] ?? null;
    if (!acceptFix(last, fix, sport)) continue;
    if (last !== null && haversineM(last, fix) < MIN_STEP_M) continue;
    kept.push(fix);
  }
  return kept;
}

/** Length of a track in metres. */
export function distanceM(track: readonly Fix[]): number {
  let total = 0;
  for (let i = 1; i < track.length; i++) total += haversineM(track[i - 1]!, track[i]!);
  return total;
}

/** Seconds per kilometre, or null when there is not enough movement to say. */
export function paceSecPerKm(distance: number, movingMs: number): number | null {
  if (distance < MIN_PACE_DISTANCE_M || movingMs <= 0) return null;
  return movingMs / 1000 / (distance / 1000);
}

export interface Split {
  /** 1 for the first kilometre, 2 for the second, and so on. */
  km: number;
  distanceM: number;
  durationMs: number;
  /** True for the last, shorter stretch. */
  partial: boolean;
  paceSecPerKm: number | null;
}

/** One split per full kilometre, then the leftover. Times are interpolated at the boundary. */
export function splits(track: readonly Fix[]): Split[] {
  if (track.length < 2) return [];
  const out: Split[] = [];
  let cumulative = 0; // distance at the start of the current step
  let boundaryT = track[0]!.t; // time at which the current split started
  let boundaryD = 0; // distance at which the current split started
  let nextKm = 1;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1]!;
    const b = track[i]!;
    const step = haversineM(a, b);
    while (step > 0 && cumulative + step >= nextKm * 1000) {
      const fraction = (nextKm * 1000 - cumulative) / step;
      const t = a.t + fraction * (b.t - a.t);
      const durationMs = t - boundaryT;
      out.push({
        km: nextKm,
        distanceM: 1000,
        durationMs,
        partial: false,
        paceSecPerKm: durationMs > 0 ? durationMs / 1000 : null,
      });
      boundaryT = t;
      boundaryD = nextKm * 1000;
      nextKm += 1;
    }
    cumulative += step;
  }
  const rest = cumulative - boundaryD;
  if (rest >= 1) {
    const durationMs = track[track.length - 1]!.t - boundaryT;
    out.push({
      km: nextKm,
      distanceM: rest,
      durationMs,
      partial: true,
      paceSecPerKm: paceSecPerKm(rest, durationMs),
    });
  }
  return out;
}

/** Total climbing in metres. Small wobbles in the altitude reading do not count. */
export function ascentM(fixes: readonly Fix[]): number {
  let ref: number | null = null;
  let total = 0;
  for (const f of fixes) {
    if (f.altitude === null) continue;
    if (ref === null) {
      ref = f.altitude;
      continue;
    }
    const change = f.altitude - ref;
    if (change >= ASCENT_HYSTERESIS_M) {
      total += change;
      ref = f.altitude;
    } else if (change <= -ASCENT_HYSTERESIS_M) {
      ref = f.altitude;
    }
  }
  return total;
}

export interface WorkoutSummary {
  distanceM: number;
  /** Wall time between start and end, minus the time spent paused. */
  elapsedMs: number;
  /** Time spent actually moving (stretches slower than STOP_SPEED_MS do not count). */
  movingMs: number;
  avgPaceSecPerKm: number | null;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  ascentM: number;
}

export function summarize(
  track: readonly Fix[],
  times: { startedAt: number; endedAt: number; pausedMs: number },
): WorkoutSummary {
  const distance = distanceM(track);
  let movingMs = 0;
  let maxSpeed = 0;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1]!;
    const b = track[i]!;
    const dt = b.t - a.t;
    if (dt <= 0) continue;
    const speed = haversineM(a, b) / (dt / 1000);
    if (speed >= STOP_SPEED_MS) {
      movingMs += dt;
      maxSpeed = Math.max(maxSpeed, speed);
    }
  }
  return {
    distanceM: distance,
    elapsedMs: Math.max(0, times.endedAt - times.startedAt - times.pausedMs),
    movingMs,
    avgPaceSecPerKm: paceSecPerKm(distance, movingMs),
    avgSpeedKmh: movingMs > 0 ? (distance / (movingMs / 1000)) * 3.6 : 0,
    maxSpeedKmh: maxSpeed * 3.6,
    ascentM: ascentM(track),
  };
}

// ---- compact storage: Google's encoded polyline at 6 decimals (about 0.1 m) ----

const POLYLINE_FACTOR = 1e6;

function encodeNumber(value: number): string {
  let v = value < 0 ? ~(value << 1) : value << 1;
  let out = '';
  while (v >= 0x20) {
    out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
    v >>= 5;
  }
  return out + String.fromCharCode(v + 63);
}

export function encodePolyline(points: readonly LatLon[]): string {
  let prevLat = 0;
  let prevLon = 0;
  let out = '';
  for (const p of points) {
    const lat = Math.round(p.lat * POLYLINE_FACTOR);
    const lon = Math.round(p.lon * POLYLINE_FACTOR);
    out += encodeNumber(lat - prevLat) + encodeNumber(lon - prevLon);
    prevLat = lat;
    prevLon = lon;
  }
  return out;
}

export function decodePolyline(encoded: string): LatLon[] {
  const points: LatLon[] = [];
  let index = 0;
  let lat = 0;
  let lon = 0;
  const next = (): number => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index <= encoded.length);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += next();
    lon += next();
    points.push({ lat: lat / POLYLINE_FACTOR, lon: lon / POLYLINE_FACTOR });
  }
  return points;
}

// ---- drawing: fit a route into a box ----

export interface Projected {
  points: { x: number; y: number }[];
  /** Pixels per metre, so a scale bar or stroke width can be derived. */
  scale: number;
}

/**
 * Flattens a route into x/y inside a width by height box, keeping its true shape (east-west
 * distances are shortened by the cosine of the latitude), north up, centred, with `padding` on
 * every side.
 */
export function projectRoute(
  route: readonly LatLon[],
  width: number,
  height: number,
  padding: number,
): Projected {
  if (route.length === 0) return { points: [], scale: 0 };
  const lat0 = route.reduce((s, p) => s + p.lat, 0) / route.length;
  const k = Math.cos(toRad(lat0));
  const mPerDeg = (Math.PI / 180) * EARTH_RADIUS_M;
  const xy = route.map((p) => ({ x: p.lon * k * mPerDeg, y: -p.lat * mPerDeg }));
  const xs = xy.map((p) => p.x);
  const ys = xy.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = maxX - minX;
  const h = maxY - minY;
  const availW = Math.max(1, width - 2 * padding);
  const availH = Math.max(1, height - 2 * padding);
  const scale =
    w === 0 && h === 0
      ? 0
      : Math.min(w === 0 ? Infinity : availW / w, h === 0 ? Infinity : availH / h);
  const offsetX = padding + (availW - w * (scale || 0)) / 2;
  const offsetY = padding + (availH - h * (scale || 0)) / 2;
  return {
    points: xy.map((p) => ({
      x: offsetX + (p.x - minX) * (scale || 0),
      y: offsetY + (p.y - minY) * (scale || 0),
    })),
    scale,
  };
}

// ---- export: GPX 1.1, readable by Strava and every other tracker ----

const GPX_TYPE: Record<Sport, string> = { walk: 'walking', run: 'running', cycle: 'cycling' };

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toGpx(workout: { name: string; sport: Sport; track: readonly Fix[] }): string {
  const points = workout.track
    .map((f) => {
      const ele = f.altitude === null ? '' : `<ele>${f.altitude}</ele>`;
      return `      <trkpt lat="${f.lat.toFixed(6)}" lon="${f.lon.toFixed(6)}">${ele}<time>${new Date(f.t).toISOString()}</time></trkpt>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Medicare" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${escapeXml(workout.name)}</name>
    <type>${GPX_TYPE[workout.sport]}</type>
    <trkseg>
${points}
    </trkseg>
  </trk>
</gpx>
`;
}

/**
 * Cuts `trimM` metres off the start and the end of a route, so a picture shared online does not
 * show where the person lives or starts. A route shorter than three times the trim is too short
 * to hide the ends and gives nothing back.
 */
export function trimRoute<T extends LatLon>(route: readonly T[], trimM: number): T[] {
  if (trimM <= 0) return [...route];
  const cumulative: number[] = [0];
  for (let i = 1; i < route.length; i++) {
    cumulative.push(cumulative[i - 1]! + haversineM(route[i - 1]!, route[i]!));
  }
  const total = cumulative[cumulative.length - 1] ?? 0;
  if (total < trimM * 3) return [];
  return route.filter((_, i) => cumulative[i]! >= trimM && cumulative[i]! <= total - trimM);
}
