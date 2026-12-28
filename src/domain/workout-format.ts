/** Plain number-to-text for workout figures (Latin digits; the screen localizes them). */

const pad = (n: number) => String(n).padStart(2, '0');

/** 5:32 or 1:02:05. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Minutes:seconds per kilometre. Slower than 60 min/km is standing still, not a pace. */
export function formatPace(secPerKm: number | null): string {
  if (secPerKm === null || secPerKm > 3600) return '--:--';
  const total = Math.round(secPerKm);
  return `${Math.floor(total / 60)}:${pad(total % 60)}`;
}

export function formatKm(metres: number): string {
  return (metres / 1000).toFixed(2);
}

export function formatSpeed(kmh: number): string {
  return kmh.toFixed(1);
}
