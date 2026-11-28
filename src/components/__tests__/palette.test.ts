import { contrastRatio } from '@/domain/contrast';

import { DARK, LIGHT, MEDICINE_COLORS, ON_MEDICINE_COLOR, type Palette } from '../palette';

type Role = keyof Palette;

/** [foreground role, background roles it appears on]. Text needs 4.5:1 (WCAG AA). */
const TEXT_PAIRS: [Role, Role[]][] = [
  ['text', ['background', 'surface', 'surfaceAlt', 'dangerSoft']],
  ['textSecondary', ['background', 'surface', 'surfaceAlt', 'dangerSoft']],
  ['primary', ['background', 'surface', 'surfaceAlt', 'primarySoft']],
  ['onPrimary', ['primary', 'success']],
  ['onBand', ['band']],
  ['onBandMuted', ['band']],
  ['success', ['background', 'surface', 'successSoft']],
  ['danger', ['background', 'surface', 'dangerSoft']],
  ['warning', ['background', 'surface', 'warningSoft']],
];

describe.each([
  ['light', LIGHT],
  ['dark', DARK],
] as const)('%s palette', (_name, palette) => {
  it.each(TEXT_PAIRS.flatMap(([fg, bgs]) => bgs.map((bg) => [fg, bg] as const)))(
    '%s on %s meets AA text contrast',
    (fg, bg) => {
      expect(contrastRatio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('defines every role in both themes with the same keys', () => {
    expect(Object.keys(palette).sort()).toEqual(Object.keys(LIGHT).sort());
  });
});

describe('medicine colors', () => {
  it.each(MEDICINE_COLORS)('%s keeps white details visible (>= 3:1)', (color) => {
    expect(contrastRatio(ON_MEDICINE_COLOR, color)).toBeGreaterThanOrEqual(3);
  });
});
