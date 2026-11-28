import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { spacing, useTheme } from './theme';
import { Text } from './ui';

/**
 * The large rounded button for the one main action of a screen (54dp high). `soft` is the quiet
 * version for an action that is available but not the point, e.g. reopening a visit.
 */
export function BigButton({
  label,
  onPress,
  icon,
  soft = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  /** Drawn in the button's text color. */
  icon?: (color: string) => ReactNode;
  soft?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const fg = soft ? theme.text : theme.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: soft ? theme.ripple : 'rgba(255,255,255,0.25)' }}
      style={({ pressed }) => ({
        height: 54,
        borderRadius: 18,
        backgroundColor: soft ? theme.surfaceAlt : theme.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
      })}
    >
      {icon ? icon(fg) : null}
      <Text style={{ color: fg, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
