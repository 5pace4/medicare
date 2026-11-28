import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { joinTime, parseTimePart, shiftTime } from '@/domain/time-of-day';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { MIN_TOUCH, radius, spacing, useTheme } from './theme';
import { Button, Text } from './ui';

/** 40dp circle with a 4dp hit slop on each side = 48dp touch target, fits narrow phones. */
const STEP = 40;
/** Holding a step button repeats it: first after HOLD_DELAY, then every HOLD_EVERY. */
const HOLD_DELAY = 450;
const HOLD_EVERY = 70;

function Step({ symbol, label, onStep }: { symbol: string; label: string; onStep: () => void }) {
  const theme = useTheme();
  const stepRef = useRef(onStep);
  const delay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const held = useRef(false);

  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  const stop = () => {
    if (delay.current) clearTimeout(delay.current);
    if (repeat.current) clearInterval(repeat.current);
    delay.current = null;
    repeat.current = null;
  };
  useEffect(() => stop, []);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => {
        held.current = false;
        delay.current = setTimeout(() => {
          held.current = true;
          repeat.current = setInterval(() => stepRef.current(), HOLD_EVERY);
        }, HOLD_DELAY);
      }}
      onPressOut={stop}
      // A tap steps once; after a hold the repeats already did the work.
      onPress={() => {
        if (!held.current) stepRef.current();
      }}
      hitSlop={(MIN_TOUCH - STEP) / 2}
      android_ripple={{ color: theme.ripple, borderless: true }}
      style={{
        width: STEP,
        height: STEP,
        borderRadius: STEP / 2,
        backgroundColor: theme.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: 22, fontWeight: '600', color: theme.primary }}>{symbol}</Text>
    </Pressable>
  );
}

/** Two digits you can tap and type into. Commits valid input at once, tidies it on blur. */
function TimePart({
  value,
  max,
  label,
  onCommit,
}: {
  value: string;
  max: number;
  label: string;
  onCommit: (n: number) => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? localizeDigits(value);

  return (
    <TextInput
      accessibilityLabel={label}
      value={shown}
      keyboardType="number-pad"
      maxLength={2}
      selectTextOnFocus
      onFocus={() => setText(value)}
      onChangeText={(next) => {
        setText(next);
        const n = parseTimePart(next, max);
        if (n !== null) onCommit(n);
      }}
      onEndEditing={() => setText(null)}
      onBlur={() => setText(null)}
      style={{
        // Shares the leftover width with the other box, so the row fits narrow phones.
        flex: 1,
        minWidth: 36,
        maxWidth: 64,
        height: 48,
        fontSize: 26,
        fontWeight: '700',
        textAlign: 'center',
        color: theme.text,
        backgroundColor: theme.surfaceAlt,
        borderRadius: radius.sm,
        paddingVertical: 0,
      }}
    />
  );
}

/**
 * Time picker without a native dependency. Hours and minutes both step by 1 (hold to repeat) and
 * can be typed directly.
 */
export function TimeStepper({
  value,
  onChange,
  label,
  onRemove,
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
  onRemove?: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const [hh = '08', mm = '00'] = value.split(':');

  // Held buttons fire many times between renders, so always step from the latest value.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const step = (minutes: number) => {
    latest.current = shiftTime(latest.current, minutes);
    onChange(latest.current);
  };
  const setHour = (h: number) => onChange(joinTime(h, Number(mm)));
  const setMinute = (m: number) => onChange(joinTime(Number(hh), m));

  return (
    <View
      accessible={false}
      style={{
        backgroundColor: theme.surface,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: theme.border,
        padding: spacing.sm,
        gap: spacing.xs,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text secondary variant="caption" style={{ fontWeight: '600', paddingLeft: spacing.xs }}>
          {label}
        </Text>
        {onRemove ? (
          <Button
            variant="ghost"
            size="sm"
            label={t('form.removeTime')}
            accessibilityLabel={t('form.removeTime')}
            onPress={onRemove}
          />
        ) : null}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
        }}
      >
        <Step symbol="−" label={t('form.hourDown')} onStep={() => step(-60)} />
        <TimePart value={hh} max={23} label={t('form.hour')} onCommit={setHour} />
        <Step symbol="+" label={t('form.hourUp')} onStep={() => step(60)} />
        <Text style={{ fontSize: 26, fontWeight: '700' }}>:</Text>
        <Step symbol="−" label={t('form.minuteDown')} onStep={() => step(-1)} />
        <TimePart value={mm} max={59} label={t('form.minute')} onCommit={setMinute} />
        <Step symbol="+" label={t('form.minuteUp')} onStep={() => step(1)} />
      </View>
    </View>
  );
}
