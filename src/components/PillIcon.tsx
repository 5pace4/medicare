import { View } from 'react-native';

import type { MedicationForm } from '@/domain/types';

import { DEFAULT_MEDICINE_COLOR, ON_MEDICINE_COLOR, withAlpha } from './theme';

/** Colored tile with a glyph that hints at the medicine form. */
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
  const g = size * 0.46;

  let glyph;
  switch (form) {
    case 'capsule':
      glyph = (
        <View
          style={{
            width: g * 1.5,
            height: g * 0.7,
            borderRadius: g,
            flexDirection: 'row',
            overflow: 'hidden',
            transform: [{ rotate: '-45deg' }],
          }}
        >
          <View style={{ flex: 1, backgroundColor: c }} />
          <View style={{ flex: 1, backgroundColor: withAlpha(c, 0.45) }} />
        </View>
      );
      break;
    case 'syrup':
      glyph = (
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: g * 0.4, height: g * 0.25, backgroundColor: c, borderRadius: 2 }} />
          <View style={{ width: g * 0.8, height: g * 1.05, backgroundColor: c, borderRadius: 5 }} />
        </View>
      );
      break;
    case 'injection':
      glyph = (
        <View style={{ alignItems: 'center', transform: [{ rotate: '45deg' }] }}>
          <View style={{ width: g * 0.12, height: g * 0.4, backgroundColor: c }} />
          <View style={{ width: g * 0.5, height: g * 0.85, backgroundColor: c, borderRadius: 3 }} />
          <View style={{ width: g * 0.9, height: g * 0.14, backgroundColor: c, borderRadius: 2 }} />
        </View>
      );
      break;
    case 'drops':
      glyph = (
        <View
          style={{
            width: g * 0.8,
            height: g * 0.8,
            backgroundColor: c,
            borderRadius: g * 0.4,
            borderTopRightRadius: 0,
            transform: [{ rotate: '-45deg' }],
          }}
        />
      );
      break;
    case 'other':
      glyph = (
        <View style={{ width: g * 0.85, height: g * 0.85, backgroundColor: c, borderRadius: 6 }} />
      );
      break;
    default: // tablet
      glyph = (
        <View
          style={{
            width: g,
            height: g,
            borderRadius: g / 2,
            backgroundColor: c,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: g * 0.16,
              left: g * 0.18,
              width: g * 0.3,
              height: g * 0.16,
              borderRadius: g * 0.1,
              backgroundColor: withAlpha(ON_MEDICINE_COLOR, 0.55),
              transform: [{ rotate: '-35deg' }],
            }}
          />
        </View>
      );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: withAlpha(c, 0.14),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {glyph}
    </View>
  );
}
