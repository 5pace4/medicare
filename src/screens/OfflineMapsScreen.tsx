import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { spacing, useTheme } from '@/components/theme';
import { Badge, Button, Card, Field, ProgressBar, SectionTitle, Text } from '@/components/ui';
import {
  flagEmoji,
  formatMegabytes,
  groupAvailable,
  hasUpdate,
  type OfflineMapEntry,
} from '@/domain/offline-maps';
import { localizeDigits } from '@/lib/format';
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
  type DownloadStatus,
  type InstalledMap,
} from '@/lib/offline-maps';

/** From this many maps on offer a search box appears; below it the whole list fits on one screen. */
const SEARCH_FROM = 8;

type Load = 'loading' | 'ready' | 'failed';

function size(bytes: number): string {
  return localizeDigits(formatMegabytes(bytes));
}

/** One country: flag, name and size, and what can be done with it right now. */
function MapRow({
  entry,
  onPhone,
  status,
  update,
  last,
}: {
  entry: OfflineMapEntry;
  onPhone: InstalledMap | undefined;
  status: DownloadStatus | undefined;
  update: boolean;
  last: boolean;
}) {
  const t = useT();
  const theme = useTheme();

  const confirmDelete = () =>
    Alert.alert(
      t('settings.maps.deleteTitle', { name: entry.name }),
      t('settings.maps.deleteBody'),
      [
        { text: t('settings.map.cancel'), style: 'cancel' },
        {
          text: t('settings.map.remove'),
          style: 'destructive',
          onPress: () => deleteMap(entry.id),
        },
      ],
    );

  let action = null;
  if (status) {
    action = null; // progress and its buttons are shown below
  } else if (onPhone) {
    action = update ? (
      <Button size="sm" label={t('settings.maps.update')} onPress={() => downloadMap(entry)} />
    ) : (
      <Badge label={`✓ ${t('settings.maps.downloaded')}`} tone="success" />
    );
  } else {
    action = (
      <Button size="sm" label={t('settings.map.download')} onPress={() => downloadMap(entry)} />
    );
  }

  return (
    <View
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        gap: spacing.sm,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: 30 }}>
          {flagEmoji(entry.iso)}
        </Text>
        <View style={{ flex: 1 }}>
          <Text variant="heading" style={{ fontSize: 17 }} numberOfLines={1}>
            {entry.name}
          </Text>
          <Text secondary variant="caption" style={{ fontSize: 14 }}>
            {size(onPhone ? onPhone.bytes : entry.bytes)}
            {onPhone && update ? ` · ${t('settings.maps.updateAvailable')}` : ''}
          </Text>
        </View>
        {action}
      </View>
      {status ? (
        <>
          <ProgressBar value={status.total > 0 ? status.received / status.total : 0} />
          <Text secondary variant="caption">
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
      ) : onPhone ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            size="sm"
            variant="ghost"
            label={t('settings.map.remove')}
            onPress={confirmDelete}
          />
        </View>
      ) : null}
    </View>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return <Card style={{ padding: 0, overflow: 'hidden' }}>{children}</Card>;
}

/**
 * Downloadable country maps. Opening the screen is the request for the list, so it loads at once.
 * Maps on the phone come first with a "Downloaded" flag (no Download button), then the rest grouped
 * by continent with a search box once the list is long.
 */
export function OfflineMapsScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  const installed = useInstalledMaps();
  const downloads = useDownloads();
  const [catalog, setCatalog] = useState<OfflineMapEntry[]>([]);
  const [load, setLoad] = useState<Load>('loading');
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    fetchCatalog()
      .then((maps) => {
        if (!alive) return;
        setCatalog(maps);
        setLoad('ready');
      })
      .catch(() => alive && setLoad('failed'));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const onPhoneIds = useMemo(() => new Set(installed.map((m) => m.id)), [installed]);
  const published = useMemo(() => new Map(catalog.map((e) => [e.id, e])), [catalog]);
  // Maps being downloaded for the first time sit with the available ones, with their progress.
  const groups = useMemo(
    () => groupAvailable(catalog, onPhoneIds, query),
    [catalog, onPhoneIds, query],
  );
  const used = installed.reduce((sum, m) => sum + m.bytes, 0);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Text secondary>{t('settings.map.offlineBody')}</Text>

      {installed.length > 0 ? (
        <>
          <SectionTitle>{t('settings.maps.onPhone')}</SectionTitle>
          <Group>
            {installed.map((m, i) => {
              const latest = published.get(m.id);
              return (
                <MapRow
                  key={m.id}
                  // The published entry has the flag and region even for a map downloaded before they existed.
                  entry={latest ? { ...m.entry, iso: latest.iso, region: latest.region } : m.entry}
                  onPhone={m}
                  status={downloads[m.id]}
                  update={latest ? hasUpdate(m.entry, latest) : false}
                  last={i === installed.length - 1}
                />
              );
            })}
          </Group>
          <Text secondary variant="caption" style={{ paddingHorizontal: spacing.xs }}>
            {t('settings.maps.used', { size: size(used) })}
          </Text>
        </>
      ) : null}

      <SectionTitle>{t('settings.maps.available')}</SectionTitle>
      {load === 'loading' ? <Text secondary>{t('settings.map.checking')}</Text> : null}
      {load === 'failed' ? (
        <Card>
          <Text secondary>{t('settings.map.checkFailed')}</Text>
          <View style={{ flexDirection: 'row' }}>
            <Button
              variant="secondary"
              label={t('settings.maps.retry')}
              onPress={() => {
                setLoad('loading');
                setAttempt((n) => n + 1);
              }}
            />
          </View>
        </Card>
      ) : null}
      {load === 'ready' ? (
        <>
          {catalog.length >= SEARCH_FROM ? (
            <Field
              label={t('settings.maps.search')}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
            />
          ) : null}
          {catalog.length === 0 ? <Text secondary>{t('settings.map.none')}</Text> : null}
          {catalog.length > 0 && groups.length === 0 ? (
            <Text secondary>
              {query.trim() === ''
                ? t('settings.maps.allDownloaded')
                : t('settings.maps.noMatch', { query: query.trim() })}
            </Text>
          ) : null}
          {groups.map((g) => (
            <View key={g.region ?? 'other'} style={{ gap: spacing.sm }}>
              {groups.length > 1 || g.region ? (
                <SectionTitle>
                  {g.region ? t(`settings.maps.region.${g.region}`) : t('settings.maps.other')}
                </SectionTitle>
              ) : null}
              <Group>
                {g.maps.map((m, i) => (
                  <MapRow
                    key={m.id}
                    entry={m}
                    onPhone={undefined}
                    status={downloads[m.id]}
                    update={false}
                    last={i === g.maps.length - 1}
                  />
                ))}
              </Group>
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}
