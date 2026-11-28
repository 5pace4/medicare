import { AppState, Dimensions } from 'react-native';
import { useSyncExternalStore } from 'react';

import { getInsets, type Insets } from '../../modules/window-insets';

/**
 * System bar / cutout insets in dp, shared by every screen.
 *
 * The native window is not always attached when the first screen renders (cold start on real
 * phones), and the answer then is "no insets", which put the tab bar under the gesture bar. So the
 * store keeps asking until the window reports ready, and asks again whenever the app returns to
 * the foreground or the window size changes (rotation, split screen, navigation mode change).
 */

let current: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
const listeners = new Set<() => void>();
let started = false;

function same(a: Insets, b: Insets) {
  return a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right;
}

/** Re-reads the insets; returns whether the window was ready. */
function refresh(): boolean {
  const { ready, ...next } = getInsets();
  if (!same(current, next)) {
    current = next;
    for (const listener of listeners) listener();
  }
  return ready;
}

function start() {
  if (started) return;
  started = true;
  let tries = 0;
  const poll = () => {
    if (!refresh() && tries++ < 60) setTimeout(poll, 100);
  };
  poll();
  AppState.addEventListener('change', (state) => {
    if (state === 'active') refresh();
  });
  Dimensions.addEventListener('change', () => {
    refresh();
    setTimeout(refresh, 100);
    setTimeout(refresh, 500);
  });
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function useInsets(): Insets {
  start();
  return useSyncExternalStore(subscribe, () => current);
}
