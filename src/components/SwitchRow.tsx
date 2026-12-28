import { Pressable, Switch } from 'react-native';

import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from './theme';
import { Text } from './ui';

/** One on/off setting: a bordered row with the label and a switch on the right. */
export function SwitchRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      onPress={() => onChange(!value)}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          minHeight: MIN_TOUCH + 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: value ? theme.primary : theme.border,
        },
        raised,
      ]}
    >
      <Text variant="heading" style={{ flex: 1 }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.border, true: theme.primary }}
        thumbColor={theme.surface}
        accessible={false}
      />
    </Pressable>
  );
}
