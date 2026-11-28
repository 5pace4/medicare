import { Pressable, View } from 'react-native';

import { CheckIcon } from './icons';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from './theme';
import { Text } from './ui';

export interface Option<T extends string> {
  value: T;
  label: string;
  /** Optional second line explaining the choice. */
  description?: string;
}

/**
 * Single-choice list shown on a settings detail page: one rounded card, a check on the chosen row.
 * Selecting applies immediately (no Save button).
 */
export function OptionList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
          overflow: 'hidden',
        },
        raised,
      ]}
    >
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            accessibilityLabel={o.description ? `${o.label}. ${o.description}` : o.label}
            onPress={() => onChange(o.value)}
            android_ripple={{ color: theme.ripple }}
            style={{
              minHeight: MIN_TOUCH + 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              backgroundColor: selected ? theme.primarySoft : theme.surface,
              borderBottomWidth: i === options.length - 1 ? 0 : 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: selected ? '700' : '500' }}>{o.label}</Text>
              {o.description ? (
                <Text secondary variant="caption" style={{ fontSize: 14 }}>
                  {o.description}
                </Text>
              ) : null}
            </View>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? theme.primary : 'transparent',
                borderWidth: selected ? 0 : 2,
                borderColor: theme.border,
              }}
            >
              {selected ? <CheckIcon color={theme.onPrimary} size={14} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
