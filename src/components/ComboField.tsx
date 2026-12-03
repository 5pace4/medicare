import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { suggest } from '@/domain/doctors';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { MIN_TOUCH, radius, spacing, useTheme } from './theme';
import { Text } from './ui';

export interface ComboOption {
  name: string;
  count: number;
}

/** How many options the dropdown shows at once; typing narrows it. */
const SHOWN = 8;

/**
 * A text field with a dropdown. Tapping it lists the options (biggest first); typing narrows the
 * list with the same matching as the search box; choosing one sets the value. The value only
 * changes when an option is chosen or cleared, so half-typed text never filters anything.
 */
export function ComboField({
  label,
  placeholder,
  options,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  options: readonly ComboOption[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);

  const shown =
    typed.trim() === ''
      ? options.slice(0, SHOWN)
      : suggest(
          options.map((o) => ({ kind: 'hospital' as const, id: o.name, label: o.name })),
          typed,
          SHOWN,
        ).map((s) => options.find((o) => o.name === s.id)!);

  const choose = (name: string) => {
    onChange(name);
    setTyped('');
    setOpen(false);
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text secondary variant="caption" style={{ fontWeight: '600' }}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
          backgroundColor: theme.surface,
          borderWidth: 1.5,
          borderColor: open || value ? theme.primary : theme.border,
          borderRadius: radius.md,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholder={value ?? placeholder}
          placeholderTextColor={value ? theme.text : theme.textSecondary}
          value={typed}
          onChangeText={(v) => {
            setTyped(v);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            setTyped('');
          }}
          style={{
            flex: 1,
            minHeight: 48,
            color: theme.text,
            fontSize: 16,
            fontWeight: value && typed === '' ? '700' : '400',
          }}
        />
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('doctors.clearField', { name: label })}
            onPress={() => {
              onChange(null);
              setTyped('');
            }}
            hitSlop={8}
            style={{
              minWidth: 32,
              minHeight: MIN_TOUCH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text secondary style={{ fontSize: 18 }}>
              ✕
            </Text>
          </Pressable>
        ) : (
          <Text secondary style={{ fontSize: 14 }}>
            ▾
          </Text>
        )}
      </View>

      {open ? (
        <View
          accessibilityRole="list"
          style={{
            backgroundColor: theme.surface,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.border,
            overflow: 'hidden',
          }}
        >
          {shown.length === 0 ? (
            <Text secondary style={{ padding: spacing.md }}>
              {t('doctors.noMatch')}
            </Text>
          ) : (
            shown.map((o, i) => (
              <Pressable
                key={o.name}
                accessibilityRole="button"
                accessibilityState={{ selected: o.name === value }}
                accessibilityLabel={`${o.name}, ${t(o.count === 1 ? 'doctors.countOne' : 'doctors.countMany', { n: localizeDigits(o.count) })}`}
                onPress={() => choose(o.name)}
                android_ripple={{ color: theme.ripple }}
                style={{
                  minHeight: MIN_TOUCH,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                  paddingHorizontal: spacing.md,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: theme.border,
                  backgroundColor: o.name === value ? theme.primarySoft : 'transparent',
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{ flex: 1, fontWeight: o.name === value ? '700' : '400' }}
                >
                  {o.name}
                </Text>
                <Text secondary variant="caption">
                  {localizeDigits(o.count)}
                </Text>
              </Pressable>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}
