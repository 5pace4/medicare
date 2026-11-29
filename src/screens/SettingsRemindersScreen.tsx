import { ScrollView } from 'react-native';

import { CheckRow } from '@/components/CheckRow';
import { OptionList, type Option } from '@/components/OptionList';
import { ReminderBanner } from '@/components/ReminderBanner';
import { spacing } from '@/components/theme';
import { Card, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { SNOOZE_MINUTES } from '@/features/doses';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import {
  LEAD_MINUTE_OPTIONS,
  setReminderAsAlarm,
  setReminderLeadMinutes,
  usePreferences,
} from '@/lib/preferences';

export function reminderLeadLabel(t: ReturnType<typeof useT>, minutes: number): string {
  return minutes === 0
    ? t('settings.leadAtTime')
    : t('settings.leadBefore', { minutes: localizeDigits(String(minutes)) });
}

export function SettingsRemindersScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const prefs = usePreferences();

  const options: Option<string>[] = LEAD_MINUTE_OPTIONS.map((m) => ({
    value: String(m),
    label: reminderLeadLabel(t, m),
  }));

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <ReminderBanner always />
      <SectionTitle>{t('settings.leadTime')}</SectionTitle>
      <CheckRow
        label={t('settings.alarmLabel')}
        checked={prefs.reminderAsAlarm}
        onChange={(value) => void setReminderAsAlarm(db, value)}
      />
      <Text secondary style={{ paddingHorizontal: spacing.xs }}>
        {t('settings.leadHint')}
      </Text>
      <OptionList
        options={options}
        value={String(prefs.reminderLeadMinutes)}
        onChange={(v) => {
          const minutes = LEAD_MINUTE_OPTIONS.find((m) => String(m) === v);
          if (minutes !== undefined) void setReminderLeadMinutes(db, minutes);
        }}
      />
      <Card>
        <Text variant="heading">{t('settings.snoozeTitle')}</Text>
        <Text secondary>
          {t('settings.snoozeBody', { minutes: localizeDigits(String(SNOOZE_MINUTES)) })}
        </Text>
      </Card>
    </ScrollView>
  );
}
