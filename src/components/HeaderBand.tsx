import { View } from 'react-native';

import { ProfileButton } from './ProfileButton';
import { radius, spacing, useRaised, useTheme, withAlpha } from './theme';
import { ProgressBar, Text } from './ui';

/**
 * The colored band that starts each tab: who is greeted (avatar and name, which open the Profile),
 * a small tag on the right (the date, or the name of the tab), and the one number that matters on
 * that tab, large, with a line under it. `progress` null hides the bar. `tone` success turns the
 * band green for "all done".
 */
export function HeaderBand({
  greeting,
  name,
  tag,
  title,
  subtitle,
  progress = null,
  tone = 'primary',
}: {
  greeting: string;
  /** Empty when the person gave no name. */
  name: string;
  tag: string;
  title: string;
  subtitle: string;
  progress?: number | null;
  tone?: 'primary' | 'success';
}) {
  const theme = useTheme();
  const raised = useRaised(2);
  const on = theme.onPrimary;
  return (
    <View
      style={[
        {
          backgroundColor: tone === 'success' ? theme.success : theme.primary,
          borderBottomLeftRadius: radius.lg,
          borderBottomRightRadius: radius.lg,
          paddingHorizontal: spacing.md,
          paddingTop: spacing.xs,
          paddingBottom: spacing.md,
          gap: spacing.xs,
        },
        raised,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <ProfileButton onColor />
        <View style={{ flex: 1 }}>
          {name ? (
            <Text style={{ color: on, fontSize: 12, opacity: 0.9 }}>{`${greeting},`}</Text>
          ) : null}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{ color: on, fontSize: 17, fontWeight: '800' }}
          >
            {name || greeting}
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 3,
            borderRadius: radius.pill,
            backgroundColor: withAlpha(on, 0.2),
          }}
        >
          <Text numberOfLines={1} style={{ color: on, fontSize: 12, fontWeight: '700' }}>
            {tag}
          </Text>
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <Text
          numberOfLines={1}
          style={{ color: on, fontSize: 24, fontWeight: '800', lineHeight: 30 }}
        >
          {title}
        </Text>
        {progress !== null ? (
          <ProgressBar value={progress} color={on} track={withAlpha(on, 0.28)} height={6} />
        ) : null}
        <Text numberOfLines={2} style={{ color: on, fontSize: 14 }}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}
