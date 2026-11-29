import { Pressable, View } from 'react-native';

import { CheckIcon } from './icons';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from './theme';
import { Text } from './ui';

/** One setting with a checkbox: a bordered row, the box on the left and a label. */
export function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onChange(!checked)}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: MIN_TOUCH,
          padding: spacing.md,
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: checked ? theme.primary : theme.border,
        },
        raised,
      ]}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 7,
          borderWidth: 2,
          borderColor: checked ? theme.primary : theme.textSecondary,
          backgroundColor: checked ? theme.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <CheckIcon color={theme.onPrimary} size={16} /> : null}
      </View>
      <Text variant="heading" style={{ flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}
