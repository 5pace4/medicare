import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { useBackupSummary } from '@/components/BackupNudge';
import { BackupIcon, BellIcon, GlobeIcon, InfoIcon, PinIcon, ThemeIcon } from '@/components/icons';
import { spacing, useTheme } from '@/components/theme';
import { db } from '@/db/client';
import { cleanProfileName } from '@/domain/profile';
import { Button, Card, Field, ListRow, RowGroup, Text } from '@/components/ui';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { setProfileName, usePreferences } from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';
import { useReminderStatus } from '@/notifications';

import { APP_VERSION } from './AboutScreen';
import { reminderLeadLabel } from './SettingsRemindersScreen';

const THEME_KEY = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
} as const;

const LANGUAGE_KEY = {
  system: 'settings.languageSystem',
  en: 'settings.english',
  bn: 'settings.bangla',
} as const;

/**
 * Profile: the person's name, then one row per setting. Each row opens its own page with details
 * and choices.
 */
export function ProfileScreen(_props: { params: undefined }) {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();
  const nav = useNavigation();
  const prefs = usePreferences();
  const { status } = useReminderStatus();
  const backup = useBackupSummary();
  const [name, setName] = useState(prefs.profileName ?? '');
  const [justSaved, setJustSaved] = useState(false);
  const dirty = cleanProfileName(name) !== (prefs.profileName ?? '');

  const attention = (on: boolean) =>
    on ? (
      <View
        accessibilityLabel={t('settings.needsAttention')}
        style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.warning }}
      />
    ) : null;

  const reminderProblem = status !== null && (!status.notifications || !status.exactAlarm);
  const reminderSummary =
    status && !status.notifications
      ? t('reminder.offTitle')
      : status && !status.exactAlarm
        ? t('reminder.exactTitle')
        : reminderLeadLabel(t, prefs.reminderLeadMinutes);

  const tile = theme.primarySoft;
  const icon = theme.primary;
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Avatar name={prefs.profileName} size={64} />
          <Text variant="heading" numberOfLines={1} style={{ flex: 1, fontSize: 22 }}>
            {prefs.profileName || t('profile.noName')}
          </Text>
        </View>
        <Field
          label={t('profile.name')}
          placeholder={t('profile.namePlaceholder')}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setJustSaved(false);
          }}
          autoCapitalize="words"
          maxLength={60}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Button
            variant="secondary"
            label={t('profile.save')}
            disabled={!dirty}
            onPress={() => {
              void setProfileName(db, name).then(() => setJustSaved(true));
            }}
          />
          {justSaved && !dirty ? (
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: theme.success, fontWeight: '700' }}
            >
              {t('profile.saved')}
            </Text>
          ) : null}
        </View>
      </Card>

      <RowGroup>
        <ListRow
          tint={tile}
          icon={<BackupIcon color={icon} size={22} />}
          title={t('backup.open')}
          subtitle={backup.text}
          badge={attention(backup.stale)}
          onPress={() => nav.navigate('backup')}
        />
        <ListRow
          tint={tile}
          icon={<GlobeIcon color={icon} size={22} />}
          title={t('settings.language')}
          subtitle={t(LANGUAGE_KEY[prefs.language])}
          onPress={() => nav.navigate('settingsLanguage')}
        />
        <ListRow
          tint={tile}
          icon={<ThemeIcon color={icon} size={22} />}
          title={t('settings.theme')}
          subtitle={t(THEME_KEY[prefs.theme])}
          onPress={() => nav.navigate('settingsTheme')}
        />
        <ListRow
          tint={tile}
          icon={<BellIcon color={icon} size={22} />}
          title={t('settings.reminders')}
          subtitle={reminderSummary}
          badge={attention(reminderProblem)}
          onPress={() => nav.navigate('settingsReminders')}
        />
        <ListRow
          tint={tile}
          icon={<PinIcon color={icon} size={22} />}
          title={t('settings.map.title')}
          subtitle={t('settings.keep.summary', { keep: t(`settings.keep.${prefs.keepWorkouts}`) })}
          onPress={() => nav.navigate('settingsMap')}
        />
        <ListRow
          last
          tint={tile}
          icon={<InfoIcon color={icon} size={22} />}
          title={t('settings.about')}
          subtitle={t('settings.aboutVersion', { version: localizeDigits(APP_VERSION) })}
          onPress={() => nav.navigate('about')}
        />
      </RowGroup>
    </ScrollView>
  );
}
