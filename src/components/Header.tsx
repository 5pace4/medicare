import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ChevronIcon } from './icons';
import { Text } from './ui';
import { MIN_TOUCH, spacing, useTheme } from './theme';

/** Top bar. `large` draws a big title with an optional subtitle (used on tab roots). */
export function Header({
  title,
  subtitle,
  onBack,
  backLabel,
  large,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  large?: boolean;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: large ? spacing.sm : spacing.xs,
        backgroundColor: theme.background,
      }}
    >
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? 'Back'}
          onPress={onBack}
          android_ripple={{ color: theme.ripple, borderless: true }}
          style={{
            width: MIN_TOUCH - 4,
            height: MIN_TOUCH - 4,
            borderRadius: (MIN_TOUCH - 4) / 2,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
            alignItems: 'center',
            justifyContent: 'center',
            paddingRight: 3,
          }}
        >
          <ChevronIcon color={theme.text} size={11} direction="left" />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {subtitle ? (
          <Text secondary variant="caption" style={{ fontSize: 14 }}>
            {subtitle}
          </Text>
        ) : null}
        <Text accessibilityRole="header" variant={large ? 'title' : 'heading'} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}
