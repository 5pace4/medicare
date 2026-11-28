import { View } from 'react-native';

import { formatLocalDate } from '@/lib/format';
import { useInsets } from '@/lib/insets';
import { useTodayLocal } from '@/lib/time';
import { useGreeting } from '@/lib/use-greeting';

import { ProfileButton } from './ProfileButton';
import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

/**
 * The fixed band at the top of the main tabs, in the logo blue. It reaches up behind the status
 * bar, does not scroll, and has rounded bottom corners. The avatar on the left opens the Profile.
 * Today (no `title`) greets the person: the date in small type over "Good morning, Tofayel". The
 * other tabs show only their name beside the avatar.
 */
export function TabHeader({ title }: { title?: string }) {
  const theme = useTheme();
  const insets = useInsets();
  const { greeting, first } = useGreeting();
  const today = useTodayLocal();
  return (
    <View
      style={{
        backgroundColor: theme.band,
        paddingTop: insets.top + spacing.sm,
        paddingBottom: spacing.md,
        paddingLeft: spacing.md + insets.left,
        paddingRight: spacing.md + insets.right,
        borderBottomLeftRadius: radius.xl,
        borderBottomRightRadius: radius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm + 4,
      }}
    >
      <ProfileButton onBand />
      <View style={{ flex: 1 }}>
        {title ? null : (
          <Text numberOfLines={1} style={{ fontSize: 14, color: theme.onBandMuted }}>
            {formatLocalDate(today, 'weekdayDayMonth')}
          </Text>
        )}
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          style={{
            fontSize: 26,
            fontWeight: '600',
            letterSpacing: -0.5,
            lineHeight: 32,
            color: theme.onBand,
          }}
        >
          {title ?? (first ? `${greeting}, ${first}` : greeting)}
        </Text>
      </View>
    </View>
  );
}
