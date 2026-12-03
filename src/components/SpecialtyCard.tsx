import { Pressable, View } from 'react-native';

import { useT } from '@/lib/i18n';
import { localizeDigits } from '@/lib/format';

import { radius, spacing, useRaised, useTheme } from './theme';
import { Text } from './ui';

/** A specialty with how many doctors it has. Tap to show only those doctors; tap again to clear. */
export function SpecialtyCard({
  name,
  count,
  selected,
  onPress,
}: {
  name: string;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const raised = useRaised();
  const countText = t(count === 1 ? 'doctors.countOne' : 'doctors.countMany', {
    n: localizeDigits(count),
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${name}, ${countText}`}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          flex: 1,
          minHeight: 96,
          padding: spacing.md,
          gap: spacing.sm,
          backgroundColor: selected ? theme.primarySoft : theme.surface,
          borderRadius: radius.lg,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? theme.primary : theme.border,
        },
        raised,
      ]}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 12,
          backgroundColor: selected ? theme.surface : theme.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: theme.primary, fontWeight: '800' }}>
          {Array.from(name)[0]?.toUpperCase()}
        </Text>
      </View>
      <View style={{ gap: 2 }}>
        <Text
          style={{ fontWeight: '700', color: selected ? theme.primary : theme.text }}
          numberOfLines={2}
        >
          {name}
        </Text>
        <Text secondary variant="caption">
          {countText}
        </Text>
      </View>
    </Pressable>
  );
}
