import { asc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Alert, FlatList, Pressable, View } from 'react-native';

import { HeaderBand } from '@/components/HeaderBand';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { PillIcon } from '@/components/PillIcon';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from '@/components/theme';
import { Button, Fab, Text } from '@/components/ui';
import { db } from '@/db/client';
import { medications, schedules } from '@/db/schema';
import { deleteMedication } from '@/features/medications';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useCollapsingHeader } from '@/lib/use-collapsing-header';
import { useGreeting } from '@/lib/use-greeting';
import { useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

export function MedicinesScreen() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised();
  const today = useTodayLocal();
  const { data } = useLiveQuery(
    db
      .select()
      .from(medications)
      .leftJoin(schedules, eq(schedules.medicationId, medications.id))
      .where(isNull(medications.archivedAt))
      .orderBy(asc(medications.name)),
  );

  const { greeting, name } = useGreeting();
  const { scrollY, onScroll } = useCollapsingHeader();
  // Counts for the band: running forever, on a course, or a course that has ended.
  const finishedCount = data.filter(
    (r) => r.schedules?.endDate && r.schedules.endDate < today,
  ).length;
  const courseCount = data.filter(
    (r) => r.schedules?.endDate && r.schedules.endDate >= today,
  ).length;
  const ongoingCount = data.length - finishedCount - courseCount;
  const bandNotes = [
    ongoingCount > 0 ? t('medicines.band.ongoing', { n: localizeDigits(ongoingCount) }) : null,
    courseCount > 0 ? t('medicines.band.course', { n: localizeDigits(courseCount) }) : null,
    finishedCount > 0 ? t('medicines.band.finished', { n: localizeDigits(finishedCount) }) : null,
  ].filter(Boolean);

  const confirmDelete = (id: string, name: string) =>
    Alert.alert(t('medicines.deleteTitle'), `${name}\n${t('medicines.deleteBody')}`, [
      { text: t('medicines.cancel'), style: 'cancel' },
      {
        text: t('medicines.delete'),
        style: 'destructive',
        onPress: () => void deleteMedication(db, id),
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <HeaderBand
        collapse={scrollY}
        greeting={greeting}
        name={name}
        tag={t('tabs.medicines')}
        title={
          data.length === 0
            ? t('medicines.band.none')
            : data.length === 1
              ? t('medicines.band.one')
              : t('medicines.band.many', { n: localizeDigits(data.length) })
        }
        subtitle={data.length === 0 ? t('medicines.emptyHint') : bandNotes.join(' · ')}
      />
      <FlatList
        data={data}
        keyExtractor={(row) => row.medications.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: 96, flexGrow: 1 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.md,
              padding: spacing.lg,
            }}
          >
            <PillIcon size={88} form="capsule" />
            <Button label={t('medicines.add')} onPress={() => nav.navigate('addMedicine')} />
          </View>
        }
        renderItem={({ item }) => {
          const m = item.medications;
          const s = item.schedules;
          const when = s
            ? s.repeatType === 'prn'
              ? t('medicines.asNeeded')
              : repeatLabel(t, s.repeatType, s.repeatInterval)
            : null;
          const finished = s?.endDate != null && s.endDate < today;
          const endNote = s?.endDate
            ? finished
              ? t('medicines.finished')
              : t('medicines.until', { date: formatLocalDate(s.endDate, 'full') })
            : null;
          return (
            <View style={{ paddingHorizontal: spacing.md }}>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: theme.surface,
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: theme.border,
                    overflow: 'hidden',
                  },
                  raised,
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('medicines.edit')} ${m.name}`}
                  onPress={() => nav.navigate('editMedicine', { id: m.id })}
                  android_ripple={{ color: theme.ripple }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    padding: spacing.md,
                  }}
                >
                  <PillIcon color={m.color} form={m.form} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="heading" numberOfLines={1}>
                      {m.name}
                    </Text>
                    <Text secondary variant="caption" style={{ fontSize: 14 }}>
                      {t(`form.forms.${m.form}`)}
                      {s ? ` · ${doseLabel(s.doseAmount, s.doseUnit)}` : ''}
                    </Text>
                    {s && s.repeatType !== 'prn' ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          gap: spacing.xs,
                          marginTop: spacing.xs,
                        }}
                      >
                        {s.timesJson.map((time) => (
                          <View
                            key={time}
                            style={{
                              backgroundColor: theme.primarySoft,
                              borderRadius: radius.pill,
                              paddingHorizontal: 10,
                              paddingVertical: 3,
                            }}
                          >
                            <Text
                              variant="caption"
                              style={{ color: theme.primary, fontWeight: '700' }}
                            >
                              {localizeDigits(time)}
                            </Text>
                          </View>
                        ))}
                        <Text secondary variant="caption" style={{ alignSelf: 'center' }}>
                          {when}
                        </Text>
                      </View>
                    ) : when ? (
                      <Text secondary variant="caption">
                        {when}
                      </Text>
                    ) : null}
                    {endNote ? (
                      <Text
                        variant="caption"
                        style={{
                          color: finished ? theme.warning : theme.textSecondary,
                          fontWeight: finished ? '700' : '400',
                        }}
                      >
                        {endNote}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('medicines.delete')} ${m.name}`}
                  onPress={() => confirmDelete(m.id, m.name)}
                  android_ripple={{ color: theme.ripple, borderless: true }}
                  style={{
                    width: MIN_TOUCH + 8,
                    alignSelf: 'stretch',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TrashIcon color={theme.danger} size={22} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {data.length > 0 ? (
        <Fab
          label={t('medicines.add')}
          bottom={spacing.md}
          onPress={() => nav.navigate('addMedicine')}
        >
          <PlusIcon color={theme.onPrimary} size={24} />
        </Fab>
      ) : null}
    </View>
  );
}

function doseLabel(amount: string, unit: string | null): string {
  return unit ? `${amount} ${unit}` : amount;
}

function repeatLabel(t: ReturnType<typeof useT>, type: string, interval: number): string {
  if (type === 'daily') return t('medicines.daily');
  if (type === 'interval') return t('medicines.everyN', { n: localizeDigits(interval) });
  return t('medicines.weekdays');
}
