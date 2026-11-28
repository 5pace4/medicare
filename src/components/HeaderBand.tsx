import { Animated, View } from 'react-native';

import { ProfileButton } from './ProfileButton';
import { radius, spacing, useRaised, useTheme, withAlpha } from './theme';
import { ProgressBar, Text } from './ui';

/** Scroll distance (dp) over which the band shrinks from full to slim. */
const COLLAPSE_OVER = 72;

/**
 * The colored band that starts each tab: who is greeted (avatar and name, which open the Profile),
 * a small tag on the right (the date, or the name of the tab), and the one number that matters on
 * that tab, large, with a line under it. `progress` null hides the bar. `tone` success turns the
 * band green for "all done".
 *
 * Given `collapse` (the list's scroll position) it stays pinned and shrinks while the list
 * scrolls: the line and the bar fade away and the number gets smaller, leaving a slim bar with
 * the avatar, the name and the number. It expands again at the top.
 */
export function HeaderBand({
  greeting,
  name,
  tag,
  title,
  subtitle,
  progress = null,
  tone = 'primary',
  collapse,
}: {
  greeting: string;
  /** Empty when the person gave no name. */
  name: string;
  tag: string;
  title: string;
  subtitle: string;
  progress?: number | null;
  tone?: 'primary' | 'success';
  collapse?: Animated.Value;
}) {
  const theme = useTheme();
  const raised = useRaised(2);
  const on = theme.onPrimary;

  // 0 = full, 1 = slim. Without a scroll position the band simply stays full.
  const p: Animated.AnimatedInterpolation<number> | 0 = collapse
    ? collapse.interpolate({
        inputRange: [0, COLLAPSE_OVER],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      })
    : 0;
  const mix = <T extends number>(full: T, slim: T) =>
    typeof p === 'number' ? full : p.interpolate({ inputRange: [0, 1], outputRange: [full, slim] });

  return (
    <Animated.View
      style={[
        {
          backgroundColor: tone === 'success' ? theme.success : theme.primary,
          borderBottomLeftRadius: radius.lg,
          borderBottomRightRadius: radius.lg,
          paddingHorizontal: spacing.md,
          paddingTop: spacing.xs,
          paddingBottom: mix(spacing.md, spacing.sm),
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
        <Animated.Text
          numberOfLines={1}
          style={{
            color: on,
            fontWeight: '800',
            fontSize: mix(24, 18),
            lineHeight: mix(30, 24),
          }}
        >
          {title}
        </Animated.Text>
        {/* The bar and the line under the number fade and fold away as the list scrolls. */}
        <Animated.View
          style={{
            overflow: 'hidden',
            gap: spacing.xs,
            maxHeight: mix(120, 0),
            opacity:
              typeof p === 'number'
                ? 1
                : p.interpolate({
                    inputRange: [0, 0.6],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
          }}
        >
          {progress !== null ? (
            <ProgressBar value={progress} color={on} track={withAlpha(on, 0.28)} height={6} />
          ) : null}
          <Text numberOfLines={2} style={{ color: on, fontSize: 14 }}>
            {subtitle}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
