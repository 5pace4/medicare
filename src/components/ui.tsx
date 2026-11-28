import type { ReactNode } from 'react';
import {
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { ChevronIcon } from './icons';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme, withAlpha } from './theme';

type Variant = 'title' | 'heading' | 'body' | 'caption';
const VARIANTS: Record<Variant, { fontSize: number; fontWeight: '400' | '600' | '700' }> = {
  title: { fontSize: 30, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 13, fontWeight: '400' },
};

export function Text({
  secondary,
  variant = 'body',
  style,
  ...props
}: TextProps & { secondary?: boolean; variant?: Variant }) {
  const theme = useTheme();
  return (
    <RNText
      {...props}
      style={[{ color: secondary ? theme.textSecondary : theme.text }, VARIANTS[variant], style]}
    />
  );
}

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  ...props
}: Omit<PressableProps, 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}) {
  const theme = useTheme();
  const bg =
    variant === 'primary'
      ? theme.primary
      : variant === 'danger'
        ? theme.dangerSoft
        : variant === 'secondary'
          ? theme.surfaceAlt
          : 'transparent';
  const fg =
    variant === 'primary'
      ? theme.onPrimary
      : variant === 'danger'
        ? theme.danger
        : variant === 'ghost'
          ? theme.primary
          : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: theme.ripple }}
      {...props}
      style={({ pressed }) => ({
        minHeight: size === 'sm' ? MIN_TOUCH : 52,
        minWidth: MIN_TOUCH,
        paddingHorizontal: size === 'sm' ? spacing.md : spacing.lg,
        borderRadius: radius.md,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: props.disabled ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <RNText style={{ color: fg, fontSize: 16, fontWeight: '600' }}>{label}</RNText>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: MIN_TOUCH,
        minWidth: MIN_TOUCH,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: selected ? theme.primarySoft : theme.surface,
        borderWidth: 1.5,
        borderColor: selected ? theme.primary : theme.border,
      }}
    >
      <RNText
        style={{
          color: selected ? theme.primary : theme.text,
          fontSize: 15,
          fontWeight: selected ? '600' : '400',
        }}
      >
        {label}
      </RNText>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text secondary variant="caption" style={{ fontWeight: '600' }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={{
          minHeight: props.multiline ? 104 : 52,
          textAlignVertical: props.multiline ? 'top' : 'center',
          paddingVertical: props.multiline ? spacing.sm : 0,
          borderWidth: 1.5,
          borderColor: error ? theme.danger : theme.border,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          color: theme.text,
          backgroundColor: theme.surface,
          fontSize: 16,
        }}
      />
      {error ? (
        <Text variant="caption" style={{ color: theme.danger }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  flat = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** No shadow, for cards nested inside other raised surfaces. */
  flat?: boolean;
}) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.sm,
          borderWidth: 1,
          borderColor: theme.border,
        },
        flat ? null : raised,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ProgressBar({
  value,
  color,
  track,
  height = 10,
}: {
  value: number;
  color?: string;
  /** Track color; defaults to a neutral surface tone. */
  track?: string;
  height?: number;
}) {
  const theme = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: track ?? theme.surfaceAlt,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color ?? theme.success,
        }}
      />
    </View>
  );
}

export function Badge({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'danger' | 'warning' | 'neutral' | 'primary';
}) {
  const theme = useTheme();
  const map = {
    success: [theme.successSoft, theme.success],
    danger: [theme.dangerSoft, theme.danger],
    warning: [theme.warningSoft, theme.warning],
    primary: [theme.primarySoft, theme.primary],
    neutral: [theme.surfaceAlt, theme.textSecondary],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        alignSelf: 'flex-start',
      }}
    >
      <RNText style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</RNText>
    </View>
  );
}

export function Fab({
  label,
  onPress,
  children,
  bottom,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  bottom: number;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: withAlpha(theme.onPrimary, 0.3), borderless: false }}
      style={{
        position: 'absolute',
        right: spacing.md,
        bottom,
        width: 60,
        height: 60,
        borderRadius: 20,
        backgroundColor: theme.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
      }}
    >
      {children}
    </Pressable>
  );
}

/** Small rounded square holding an icon, tinted by a role color. */
export function IconTile({
  children,
  tint,
  size = 40,
}: {
  children: ReactNode;
  /** Background color; the icon passed as children supplies its own color. */
  tint: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

/** Small uppercase label above a group of rows or cards. */
export function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      secondary
      variant="caption"
      style={{
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        paddingHorizontal: spacing.xs,
      }}
    >
      {children}
    </Text>
  );
}

/**
 * One row of a list: icon tile, title, current value or hint, chevron. Put a group of rows inside
 * <RowGroup> so they share one rounded card with hairline dividers.
 */
export function ListRow({
  icon,
  tint,
  title,
  subtitle,
  badge,
  onPress,
  last = false,
}: {
  icon: ReactNode;
  tint: string;
  title: string;
  subtitle?: string;
  /** Shown before the chevron, e.g. an attention dot. */
  badge?: ReactNode;
  onPress: () => void;
  last?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={{
        minHeight: 68,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.border,
      }}
    >
      <IconTile tint={tint}>{icon}</IconTile>
      <View style={{ flex: 1 }}>
        <Text variant="heading" style={{ fontSize: 17 }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text secondary variant="caption" style={{ fontSize: 14 }} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {badge}
      <ChevronIcon color={theme.textSecondary} size={9} />
    </Pressable>
  );
}

/** Rounded card that clips its rows, so ripples and dividers follow the corners. */
export function RowGroup({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const raised = useRaised();
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
          overflow: 'hidden',
        },
        raised,
      ]}
    >
      {children}
    </View>
  );
}
