import { ScrollView } from 'react-native';

import { OptionList, type Option } from '@/components/OptionList';
import { spacing } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { setLanguagePreference, usePreferences, type LanguagePreference } from '@/lib/preferences';

export function SettingsLanguageScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const prefs = usePreferences();
  const options: Option<LanguagePreference>[] = [
    { value: 'system', label: t('settings.languageSystem') },
    { value: 'en', label: t('settings.english') },
    { value: 'bn', label: t('settings.bangla') },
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
        {t('settings.languageHint')}
      </Text>
      <OptionList
        options={options}
        value={prefs.language}
        onChange={(v) => void setLanguagePreference(db, v)}
      />
    </ScrollView>
  );
}
