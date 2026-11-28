import { ScrollView } from 'react-native';

import { OptionList, type Option } from '@/components/OptionList';
import { spacing } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { setThemePreference, usePreferences, type ThemePreference } from '@/lib/preferences';

export function SettingsThemeScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const prefs = usePreferences();
  const options: Option<ThemePreference>[] = [
    {
      value: 'system',
      label: t('settings.themeSystem'),
      description: t('settings.themeSystemHint'),
    },
    { value: 'light', label: t('settings.themeLight') },
    { value: 'dark', label: t('settings.themeDark') },
  ];
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Text secondary style={{ paddingHorizontal: spacing.xs }}>
        {t('settings.themeHint')}
      </Text>
      <OptionList
        options={options}
        value={prefs.theme}
        onChange={(v) => void setThemePreference(db, v)}
      />
    </ScrollView>
  );
}
