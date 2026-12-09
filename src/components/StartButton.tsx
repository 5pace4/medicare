import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from './theme';
import { Text } from './ui';

const SIZE = 176;
const C = SIZE / 2;

interface Ring {
  r: number;
  width: number;
  /** Dash and gap lengths, so each ring is broken into arcs of different lengths. */
  dash: string;
  /** Seconds for one turn when ready; negative turns the other way. */
  seconds: number;
  opacity: number;
}

const RINGS: readonly Ring[] = [
  { r: 84, width: 3, dash: '150 30 56 24 96 32', seconds: 18, opacity: 0.9 },
  { r: 74, width: 3, dash: '90 22 170 28', seconds: -12, opacity: 0.7 },
  { r: 64, width: 2, dash: '48 20 120 22 32 24', seconds: 9, opacity: 0.55 },
];

/** One broken ring that turns forever; still when the person asked the phone to reduce motion. */
function SpinningRing({ ring, calm, still }: { ring: Ring; calm: boolean; still: boolean }) {
  const theme = useTheme();
  const [turn] = useState(() => new Animated.Value(0));
  // Waiting for GPS the rings drift slowly, once there is a signal they pick up speed.
  const seconds = Math.abs(ring.seconds) * (calm ? 3 : 1);
  useEffect(() => {
    if (still) return;
    turn.setValue(0);
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: seconds * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn, seconds, still]);
  const spin = turn.interpolate({
    inputRange: [0, 1],
    outputRange: ring.seconds < 0 ? ['360deg', '0deg'] : ['0deg', '360deg'],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', width: SIZE, height: SIZE, transform: [{ rotate: spin }] }}
    >
      <Svg width={SIZE} height={SIZE}>
        <Circle
          cx={C}
          cy={C}
          r={ring.r}
          fill="none"
          stroke={theme.primary}
          strokeOpacity={calm ? ring.opacity * 0.45 : ring.opacity}
          strokeWidth={ring.width}
          strokeDasharray={ring.dash}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

/**
 * The big round Start button: a solid disc inside three broken rings that keep turning. While the
 * GPS has no good lock yet (`calm`) the rings are dim and slow; with a good signal they brighten
 * and speed up, which tells the person it is time to go before they read anything.
 */
export function StartButton({
  label,
  calm,
  disabled,
  onPress,
}: {
  label: string;
  /** No good GPS lock yet: dim and slow rings. The button still works. */
  calm: boolean;
  /** Already starting: ignore presses. */
  disabled: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const [press] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);
  const to = (value: number) =>
    Animated.spring(press, {
      toValue: value,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();

  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => to(0.94)}
        onPressOut={() => to(1)}
        style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}
      >
        {RINGS.map((ring) => (
          <SpinningRing key={ring.r} ring={ring} calm={calm} still={reduceMotion} />
        ))}
        <Animated.View
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.primary,
            opacity: calm ? 0.55 : 1,
            transform: [{ scale: press }],
          }}
        >
          <Text
            style={{
              color: theme.onPrimary,
              fontSize: 24,
              fontWeight: '800',
              letterSpacing: 2,
            }}
          >
            {label.toUpperCase()}
          </Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}
