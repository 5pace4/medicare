import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { OptionList, type Option } from '@/components/OptionList';
import { SwitchRow } from '@/components/SwitchRow';
import { spacing } from '@/components/theme';
import { Button, Card, ProgressBar, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { formatMegabytes, type OfflineMapEntry } from '@/domain/offline-maps';
import { KEEP_OPTIONS } from '@/domain/workout-retention';
import { localizeDigits } from '@/lib/format';
import { requestStepAccess } from '@/features/workouts/steps';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import {
  cancelDownload,
  deleteMap,
  downloadMap,
  fetchCatalog,
  pauseDownload,
  resumeDownload,
  useDownloads,
  useInstalledMaps,
} from '@/lib/offline-maps';
import {
  setCountSteps,
  setKeepWorkouts,
  setLiveMapWhileRecording,
  setMapOnWorkouts,
  setMapOnline,
  usePreferences,
} from '@/lib/preferences';

function OfflineMaps() {
  const t = useT();
  const installed = useInstalledMaps();
  const downloads = useDownloads();
  const [catalog, setCatalog] = useState<OfflineMapEntry[] | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');

  const load = () => {
    setState('loading');
    fetchCatalog()
      .then((maps) => {
        setCatalog(maps);
        setState('idle');
      })
      .catch(() => setState('failed'));
  };

  const size = (bytes: number) => localizeDigits(formatMegabytes(bytes));
  const rows = new Map<string, OfflineMapEntry>();
  for (const m of installed) rows.set(m.id, m.entry);
  for (const e of catalog ?? []) rows.set(e.id, e);

  return (
    <>
      <SectionTitle>{t('settings.map.downloaded')}</SectionTitle>
      <Text secondary style={{ paddingHorizontal: spacing.xs }}>
        {t('settings.map.offlineBody')}
      </Text>
      {[...rows.values()].map((entry) => {
        const have = installed.find((m) => m.id === entry.id);
        const status = downloads[entry.id];
        return (
          <Card key={entry.id}>
            <Text variant="heading">{entry.name}</Text>
            <Text secondary>
              {have
                ? t('settings.map.installed', { size: size(have.bytes) })
                : t('settings.map.sizeOf', { size: size(entry.bytes) })}
            </Text>
            {status ? (
              <>
                <ProgressBar value={status.total > 0 ? status.received / status.total : 0} />
                <Text secondary>
                  {status.state === 'failed'
                    ? t('settings.map.failed')
                    : status.state === 'paused'
                      ? t('settings.map.paused')
                      : t('settings.map.progress', {
                          done: size(status.received),
                          total: size(status.total),
                        })}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  {status.state === 'downloading' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      label={t('settings.map.pause')}
                      onPress={() => pauseDownload(entry.id)}
                    />
                  ) : (
                    <Button
                      size="sm"
                      label={t('settings.map.resume')}
                      onPress={() => resumeDownload(entry)}
                    />
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t('settings.map.cancel')}
                    onPress={() => cancelDownload(entry.id)}
                  />
                </View>
              </>
            ) : have ? (
              <View style={{ flexDirection: 'row' }}>
                <Button
                  size="sm"
                  variant="danger"
                  label={t('settings.map.remove')}
                  onPress={() => deleteMap(entry.id)}
                />
              </View>
            ) : (
              <View style={{ flexDirection: 'row' }}>
                <Button
                  size="sm"
                  label={t('settings.map.download')}
                  onPress={() => downloadMap(entry)}
                />
              </View>
            )}
          </Card>
        );
      })}
      {catalog && catalog.length === 0 && installed.length === 0 ? (
        <Text secondary>{t('settings.map.none')}</Text>
      ) : null}
      {state === 'failed' ? <Text secondary>{t('settings.map.checkFailed')}</Text> : null}
      {catalog === null ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="secondary"
            disabled={state === 'loading'}
            label={t(state === 'loading' ? 'settings.map.checking' : 'settings.map.check')}
            onPress={load}
          />
        </View>
      ) : null}
    </>
  );
}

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

  const changeSteps = (value: boolean) => {
    if (!value) return void setCountSteps(db, false);
    void requestStepAccess().then((access) => {
      void setCountSteps(db, access === 'granted');
      if (access !== 'granted')
        Alert.alert(t(access === 'missing' ? 'settings.steps.missing' : 'settings.steps.denied'));
    });
  };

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
          <OfflineMaps />
        </>
      ) : null}
      <SwitchRow
        label={t('settings.steps.label')}
        value={prefs.countSteps}
        onChange={changeSteps}
      />
      <Text secondary style={{ paddingHorizontal: spacing.xs }}>
        {t('settings.steps.hint')}
      </Text>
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
