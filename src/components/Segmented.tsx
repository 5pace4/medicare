import { Pressable, Text as RNText, View } from 'react-native';

import { MIN_TOUCH, radius, useTheme } from './theme';

export interface SegmentOption<K extends string> {
  key: K;
  label: string;
  /** Accent for the selected segment and its dot. */
  color: string;
  soft: string;
}

/** A row of equal segments to pick one option, e.g. how strong a symptom is. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  label,
  dots = true,
}: {
  options: readonly SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Spoken name of the whole group. */
  label: string;
  /** A colored dot before each label (for choices that are colors, like severity). */
  dots?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: theme.surface,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: theme.border,
        padding: 3,
        gap: 3,
      }}
    >
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.key)}
            android_ripple={{ color: theme.ripple }}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH - 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderRadius: radius.md - 4,
              backgroundColor: selected ? o.soft : 'transparent',
            }}
          >
            {dots ? (
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: o.color }} />
            ) : null}
            <RNText
              numberOfLines={1}
              style={{
                color: selected ? o.color : theme.text,
                fontSize: 15,
                fontWeight: selected ? '700' : '500',
              }}
            >
              {o.label}
            </RNText>
          </Pressable>
        );
      })}
    </View>
  );
}
