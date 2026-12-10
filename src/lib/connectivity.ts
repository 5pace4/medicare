import { useEffect, useState } from 'react';

/** How long a check stays valid, so several maps on screen share one request. */
const FRESH_MS = 30_000;
/** A connection that cannot answer a tiny request in this time is not worth drawing a map with. */
const TIMEOUT_MS = 3_000;
/** While a map is shown, look again this often (a walk can leave and re-enter coverage). */
const RECHECK_MS = 60_000;

let last: { at: number; ok: boolean } | null = null;

/**
 * Whether the phone can reach the map service right now. A bare "connected" flag is not enough
 * (a Wi-Fi with no internet says it is connected), so this asks the service itself with a tiny
 * request that carries no data about the person.
 */
export async function canReach(url: string): Promise<boolean> {
  if (last && Date.now() - last.at < FRESH_MS) return last.ok;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let ok = false;
  try {
    const response = await fetch(url, { method: 'HEAD', signal: controller.signal });
    ok = response.ok;
  } catch {
    ok = false;
  } finally {
    clearTimeout(timer);
  }
  last = { at: Date.now(), ok };
  return ok;
}

/**
 * True while `url` can be reached. Does nothing (no request) when `enabled` is false, so a person
 * who has not allowed the internet map never triggers a request. Starts as not connected so the
 * downloaded map draws at once and the online one takes over when the check succeeds.
 */
export function useCanReach(url: string, enabled: boolean): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const check = () =>
      void canReach(url).then((reachable) => {
        if (alive) setOk(reachable);
      });
    check();
    const timer = setInterval(check, RECHECK_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [url, enabled]);
  return enabled && ok;
}
