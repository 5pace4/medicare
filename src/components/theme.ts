import { useColorScheme, type ViewStyle } from 'react-native';

import { usePreferences } from '@/lib/preferences';

import { DARK, LIGHT, MEDICINE_COLORS, ON_MEDICINE_COLOR, type Palette } from './palette';

export { MEDICINE_COLORS, ON_MEDICINE_COLOR };
export type Theme = Palette;

/** Effective color scheme: the user's choice, or the system setting when set to 'system'. */
export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const { theme } = usePreferences();
  return (theme === 'system' ? system : theme) === 'dark' ? 'dark' : 'light';
}

export function useTheme(): Theme {
  return useScheme() === 'dark' ? DARK : LIGHT;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 24, xl: 28, pill: 999 } as const;

/** Soft raised-card shadow. Dark theme relies on borders and tone instead (shadows vanish there). */
export function useRaised(level: 1 | 2 = 1): ViewStyle {
  const theme = useTheme();
  if (useScheme() === 'dark') return {};
  return {
    shadowColor: theme.shadow,
    shadowOpacity: level === 1 ? 0.06 : 0.12,
    shadowRadius: level === 1 ? 8 : 14,
    shadowOffset: { width: 0, height: level === 1 ? 2 : 4 },
    elevation: level === 1 ? 2 : 5,
  };
}
/** Accessibility: minimum touch target. */
export const MIN_TOUCH = 48;

export const DEFAULT_MEDICINE_COLOR = MEDICINE_COLORS[0];

/** `#RRGGBB` + opacity (0..1) -> `#RRGGBBAA`. */
export function withAlpha(hex: string, opacity: number): string {
  const a = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
