import { View } from 'react-native';

import { formatLocalDate } from '@/lib/format';
import { useInsets } from '@/lib/insets';
import { useTodayLocal } from '@/lib/time';
import { firstName } from '@/domain/profile';
import { usePreferences } from '@/lib/preferences';

import { ProfileButton } from './ProfileButton';
import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

const APP_NAME = 'Medicare';

/**
 * The fixed band at the top of the main tabs, in the logo blue. It reaches up behind the status
 * bar, does not scroll, and has rounded bottom corners. The avatar on the left opens the Profile.
 * Today (no `title`) shows the person's name (first word only; the app name when none is set) under the date. The
 * other tabs show only their name beside the avatar.
 */
export function TabHeader({ title }: { title?: string }) {
  const theme = useTheme();
  const insets = useInsets();
  const { profileName } = usePreferences();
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
          {title ?? (firstName(profileName ?? '') || APP_NAME)}
        </Text>
      </View>
    </View>
  );
}
