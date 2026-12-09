import { ScrollView } from 'react-native';

import { SwitchRow } from '@/components/SwitchRow';
import { spacing } from '@/components/theme';
import { Card, Text } from '@/components/ui';
import { db } from '@/db/client';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { setLiveMapWhileRecording, setMapOnWorkouts, usePreferences } from '@/lib/preferences';

/** The map behind a workout route is the one thing that uses the internet, so it is opt-in. */
export function SettingsMapScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const prefs = usePreferences();

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Card>
        <Text variant="heading">{t('settings.map.privacyTitle')}</Text>
        <Text secondary>{t('settings.map.privacyBody')}</Text>
      </Card>
      <SwitchRow
        label={t('settings.map.finished')}
        value={prefs.mapOnWorkouts}
        onChange={(value) => void setMapOnWorkouts(db, value)}
      />
      {prefs.mapOnWorkouts ? (
        <>
          <SwitchRow
            label={t('settings.map.live')}
            value={prefs.liveMapWhileRecording}
            onChange={(value) => void setLiveMapWhileRecording(db, value)}
          />
          <Text secondary style={{ paddingHorizontal: spacing.xs }}>
            {t('settings.map.liveHint')}
          </Text>
        </>
      ) : null}
    </ScrollView>
  );
}
