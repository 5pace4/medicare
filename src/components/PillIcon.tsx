import { View } from 'react-native';

import type { MedicationForm } from '@/domain/types';

import { FormGlyph } from './icons';
import { DEFAULT_MEDICINE_COLOR, withAlpha } from './theme';

/** Rounded tile tinted with the medicine's color, with a line glyph that hints at its form. */
export function PillIcon({
  color,
  form,
  size = 48,
}: {
  color?: string | null;
  form?: MedicationForm | null;
  size?: number;
}) {
  const c = color ?? DEFAULT_MEDICINE_COLOR;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: withAlpha(c, 0.14),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <FormGlyph form={form} color={c} size={size * 0.52} />
    </View>
  );
}
