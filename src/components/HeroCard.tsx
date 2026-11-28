import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { BigButton } from './BigButton';
import { CheckIcon } from './icons';
import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

const RING = 64;
const STROKE = 7;
const R = (RING - STROKE) / 2;
const LENGTH = 2 * Math.PI * R;

/** A progress ring with a short label in the middle. */
function Ring({ progress, label, color }: { progress: number; label: string; color: string }) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: RING, height: RING }}>
      <Svg width={RING} height={RING}>
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={R}
          stroke={theme.surfaceAlt}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={R}
          stroke={color}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${LENGTH * clamped} ${LENGTH}`}
          rotation="-90"
          origin={`${RING / 2}, ${RING / 2}`}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          inset: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '600' }}>{label}</Text>
      </View>
    </View>
  );
}

/**
 * The big card at the top of Today: the day's progress as a ring, the next dose in words, and one
 * large button to take it. `progress` null (nothing scheduled) leaves the ring out; `action` null
 * leaves the button out; `done` turns the ring green.
 */
export function HeroCard({
  progress,
  ringLabel,
  eyebrow,
  title,
  subtitle,
  action,
  done = false,
}: {
  progress: number | null;
  ringLabel: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  action?: { label: string; onPress: () => void } | null;
  done?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.md }}>
      <View
        style={{
          backgroundColor: theme.surface,
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: theme.border,
          padding: spacing.md,
          gap: spacing.md - 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          {progress !== null ? (
            <Ring
              progress={progress}
              label={ringLabel}
              color={done ? theme.success : theme.primary}
            />
          ) : null}
          <View style={{ flex: 1, gap: 2 }}>
            {eyebrow ? (
              <Text secondary variant="caption" style={{ fontWeight: '600', fontSize: 13 }}>
                {eyebrow}
              </Text>
            ) : null}
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              style={{ fontSize: 20, fontWeight: '600', color: done ? theme.success : theme.text }}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text secondary numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {action ? (
          <BigButton
            label={action.label}
            onPress={action.onPress}
            icon={(color) => <CheckIcon color={color} size={20} />}
          />
        ) : null}
      </View>
    </View>
  );
}
