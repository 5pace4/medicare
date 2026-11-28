import { requireNativeModule } from 'expo';

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** What the native side reports: insets plus whether the window was attached when asked. */
export type InsetsReading = Insets & { ready: boolean };

interface WindowInsetsNative {
  getInsets(): Insets & { ready?: boolean };
}

export const NO_INSETS: Insets = { top: 0, bottom: 0, left: 0, right: 0 };

let native: WindowInsetsNative | null = null;
try {
  native = requireNativeModule<WindowInsetsNative>('WindowInsets');
} catch {
  // Not available (unit tests, non-Android): behave as if there are no insets.
}

/** System bar + cutout insets in dp. Returns zeros (ready) when there is no native module. */
export function getInsets(): InsetsReading {
  if (!native) return { ...NO_INSETS, ready: true };
  const r = native.getInsets();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, ready: r.ready !== false };
}
