import { ScrollView } from 'react-native';

import { PinIcon } from '@/components/icons';
import { OptionList, type Option } from '@/components/OptionList';
import { SwitchRow } from '@/components/SwitchRow';
import { spacing, useTheme } from '@/components/theme';
import { Card, ListRow, RowGroup, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { formatMegabytes } from '@/domain/offline-maps';
import { KEEP_OPTIONS } from '@/domain/workout-retention';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useInstalledMaps } from '@/lib/offline-maps';
import {
  setKeepWorkouts,
  setLiveMapWhileRecording,
  setMapOnWorkouts,
  setMapOnline,
  usePreferences,
} from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';

/**
 * Workout settings. The map behind a route is the one thing that uses the internet, so it is
 * opt-in; finished workouts are deleted after the chosen time so they do not pile up.
 */
export function SettingsMapScreen(_props: { params: undefined }) {
  const t = useT();
  const theme = useTheme();
  const nav = useNavigation();
  const insets = useInsets();
  const prefs = usePreferences();
  const installed = useInstalledMaps();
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
          <SwitchRow
            label={t('settings.map.online')}
            value={prefs.mapOnline}
            onChange={(value) => void setMapOnline(db, value)}
          />
          <Text secondary style={{ paddingHorizontal: spacing.xs }}>
            {t('settings.map.onlineHint')}
          </Text>
          <RowGroup>
            <ListRow
              last
              tint={theme.primarySoft}
              icon={<PinIcon color={theme.primary} size={22} />}
              title={t('settings.maps.title')}
              subtitle={
                installed.length === 0
                  ? t('settings.maps.none')
                  : t('settings.maps.summary', {
                      names: installed.map((m) => m.entry.name).join(', '),
                      size: localizeDigits(
                        formatMegabytes(installed.reduce((n, m) => n + m.bytes, 0)),
                      ),
                    })
              }
              onPress={() => nav.navigate('settingsOfflineMaps')}
            />
          </RowGroup>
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
