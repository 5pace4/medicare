import type { ReactElement } from 'react';
import { View } from 'react-native';

import { HOUR_MS, useDismissal } from '@/lib/dismissal';
import { useReminderStatus } from '@/notifications';
import { useT } from '@/lib/i18n';

import { SwipeToDismiss } from './SwipeToDismiss';
import { spacing, useTheme } from './theme';
import { Button, Card, Text } from './ui';

const WARNING_HIDE_HOURS = 24;

/**
 * Warns when reminders cannot fire reliably (permission denied, exact alarms off).
 * Renders nothing when everything is fine, unless `always` (Settings) asks for the status line.
 */
export function ReminderBanner({
  always = false,
  inset = false,
}: {
  always?: boolean;
  /** Adds the screen gutter, for use inside full-width lists. */
  inset?: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  const { status, allowNotifications, allowExactAlarms } = useReminderStatus();
  const { hidden, dismiss } = useDismissal(
    'dismissed_reminder_banner_at',
    WARNING_HIDE_HOURS * HOUR_MS,
  );
  if (!status) return null;
  // Warnings can be swiped away on Today for a day; the Settings page always shows the status.
  const wrap = (card: ReactElement) => {
    const content = always ? card : <SwipeToDismiss onDismiss={dismiss}>{card}</SwipeToDismiss>;
    return inset ? <View style={{ paddingHorizontal: spacing.md }}>{content}</View> : content;
  };
  const problem = !status.notifications || !status.exactAlarm;
  if (!always && problem && hidden) return null;

  if (!status.notifications) {
    return wrap(
      <Card style={{ borderColor: theme.warning, borderWidth: 1.5 }}>
        <Text variant="heading">{t('reminder.offTitle')}</Text>
        <Text secondary>{t('reminder.offBody')}</Text>
        <Button
          label={status.canAskAgain ? t('reminder.allow') : t('reminder.openSettings')}
          onPress={() => void allowNotifications()}
        />
      </Card>,
    );
  }

  if (!status.exactAlarm) {
    return wrap(
      <Card style={{ borderColor: theme.warning, borderWidth: 1.5 }}>
        <Text variant="heading">{t('reminder.exactTitle')}</Text>
        <Text secondary>{t('reminder.exactBody')}</Text>
        <Button label={t('reminder.allowExact')} onPress={() => void allowExactAlarms()} />
      </Card>,
    );
  }

  if (!always) return null;
  return wrap(
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.success }} />
        <Text variant="heading">{t('reminder.onTitle')}</Text>
      </View>
      <Text secondary>{t('reminder.onBody')}</Text>
    </Card>,
  );
}
