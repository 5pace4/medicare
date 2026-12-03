import { View } from 'react-native';

import type { MedicationForm } from '@/domain/types';

import { CheckIcon, FormGlyph } from './icons';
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

/** Rounded tile tinted with the task's color, with a check mark. The task's counterpart of PillIcon. */
export function TaskTile({ color, size = 48 }: { color?: string | null; size?: number }) {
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
      <CheckIcon color={c} size={size * 0.52} />
    </View>
  );
}
