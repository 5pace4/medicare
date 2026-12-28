/**
 * The one color palette for the whole app (pure data, no React Native imports).
 *
 * Semantic roles, used consistently everywhere:
 *   primary  = actions, selection, upcoming        success = taken / complete
 *   warning  = skipped / partially taken           danger  = missed / destructive
 *   neutral  = surfaces, borders, secondary text
 * Every text/background pair is checked for WCAG AA contrast in __tests__/palette.test.ts.
 * Never write a hex color in a screen or component: add a role here instead.
 */

export const LIGHT = {
  background: '#F2F6F5',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3F1',
  text: '#0F1B17',
  textSecondary: '#556560',
  border: '#DDE7E4',
  primary: '#1366E3',
  onPrimary: '#FFFFFF',
  /** The fixed header band at the top of each tab: the logo blue. */
  band: '#1570EF',
  onBand: '#FFFFFF',
  /** Secondary text on the band (the date). */
  onBandMuted: '#FFFFFF',
  /** Translucent disc behind the avatar on the band. */
  bandAvatar: 'rgba(255,255,255,0.22)',
  /** Frosted panel on the band (share card stats). */
  bandPanel: 'rgba(255,255,255,0.14)',
  /** The deeper blue the band fades to (share card background). */
  bandShade: '#0A3FA8',
  /** Mint from the logo, for the one thing to notice on the band. */
  bandAccent: '#7CF2C0',
  primarySoft: '#EFF6FF',
  success: '#067647',
  successSoft: '#ECFDF3',
  danger: '#B42318',
  dangerSoft: '#FEF3F2',
  warning: '#B54708',
  warningSoft: '#FFFAEB',
  /** Touch ripple on neutral surfaces. */
  ripple: 'rgba(16,24,40,0.12)',
  /** Shadow color for raised cards (dark theme draws borders instead of shadows). */
  shadow: '#101828',
};

export type Palette = typeof LIGHT;

export const DARK: Palette = {
  background: '#0B0F14',
  surface: '#151B23',
  surfaceAlt: '#1D2530',
  text: '#F2F4F7',
  textSecondary: '#98A2B3',
  border: '#2A3441',
  primary: '#53A1FF',
  onPrimary: '#0B0F14',
  band: '#12408A',
  onBand: '#FFFFFF',
  onBandMuted: '#D3E3FC',
  bandAvatar: 'rgba(255,255,255,0.18)',
  bandPanel: 'rgba(255,255,255,0.1)',
  bandShade: '#0A2556',
  bandAccent: '#7CF2C0',
  primarySoft: '#14233A',
  success: '#47CD89',
  successSoft: '#0F2A1D',
  danger: '#F97066',
  dangerSoft: '#3A1512',
  warning: '#FDB022',
  warningSoft: '#33250A',
  ripple: 'rgba(242,244,247,0.16)',
  shadow: '#000000',
};

/** Content drawn on top of a medicine color (check mark, pill details). Same in both themes. */
export const ON_MEDICINE_COLOR = '#FFFFFF';

/** Colors a medicine can be tagged with. Each has >= 3:1 contrast with ON_MEDICINE_COLOR. */
export const MEDICINE_COLORS = [
  '#1570EF',
  '#039855',
  '#DC6803',
  '#D92D20',
  '#7A5AF8',
  '#DD2590',
  '#0086C9',
  '#667085',
] as const;
