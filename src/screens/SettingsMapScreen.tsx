import { ScrollView } from 'react-native';

import { OptionList, type Option } from '@/components/OptionList';
import { SwitchRow } from '@/components/SwitchRow';
import { spacing } from '@/components/theme';
import { Card, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { KEEP_OPTIONS } from '@/domain/workout-retention';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import {
  setKeepWorkouts,
  setLiveMapWhileRecording,
  setMapOnWorkouts,
  usePreferences,
} from '@/lib/preferences';

/**
 * Workout settings. The map behind a route is the one thing that uses the internet, so it is
 * opt-in; finished workouts are deleted after the chosen time so they do not pile up.
 */
export function SettingsMapScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const prefs = usePreferences();
  const keepOptions: Option<(typeof KEEP_OPTIONS)[number]>[] = KEEP_OPTIONS.map((k) => ({
    value: k,
    label: t(`settings.keep.${k}`),
  }));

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
      <SectionTitle>{t('settings.keep.title')}</SectionTitle>
      <OptionList
        options={keepOptions}
        value={prefs.keepWorkouts}
        onChange={(value) => void setKeepWorkouts(db, value)}
      />
      <Text secondary style={{ paddingHorizontal: spacing.xs }}>
        {t('settings.keep.hint')}
      </Text>
    </ScrollView>
  );
}
