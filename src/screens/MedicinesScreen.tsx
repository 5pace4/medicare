import { and, asc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { Alert, FlatList, Pressable, View } from 'react-native';

import { SummaryCard } from '@/components/SummaryCard';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { PillIcon, TaskTile } from '@/components/PillIcon';
import { usePullRefresh } from '@/components/PullRefresh';
import { Segmented } from '@/components/Segmented';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from '@/components/theme';
import { Button, Fab, Text } from '@/components/ui';
import { db } from '@/db/client';
import { medications, schedules } from '@/db/schema';
import type { ItemKind } from '@/domain/types';
import { deleteMedication } from '@/features/medications';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { WorkoutsPane } from './WorkoutsPane';

/** The medicines, or the tasks, with their schedule; the same list for both kinds. */
function PlanList({ kind }: { kind: ItemKind }) {
  const task = kind === 'task';
  const ns = task ? 'tasks' : 'medicines';
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised();
  const today = useTodayLocal();
  const { control, tick } = usePullRefresh();
  const { data } = useLiveQuery(
    db
      .select()
      .from(medications)
      .leftJoin(schedules, eq(schedules.medicationId, medications.id))
      .where(and(isNull(medications.archivedAt), eq(medications.kind, kind)))
      .orderBy(asc(medications.name)),
    [kind, tick],
  );

  // Counts for the band: running forever, on a course, or a course that has ended.
  const finishedCount = data.filter(
    (r) => r.schedules?.endDate && r.schedules.endDate < today,
  ).length;
  const courseCount = data.filter(
    (r) => r.schedules?.endDate && r.schedules.endDate >= today,
  ).length;
  const ongoingCount = data.length - finishedCount - courseCount;
  const bandNotes = [
    ongoingCount > 0 ? t(`${ns}.band.ongoing`, { n: localizeDigits(ongoingCount) }) : null,
    courseCount > 0 ? t(`${ns}.band.course`, { n: localizeDigits(courseCount) }) : null,
    finishedCount > 0 ? t(`${ns}.band.finished`, { n: localizeDigits(finishedCount) }) : null,
  ].filter(Boolean);

  const confirmDelete = (id: string, name: string) =>
    Alert.alert(t(`${ns}.deleteTitle`), `${name}\n${t(`${ns}.deleteBody`)}`, [
      { text: t('medicines.cancel'), style: 'cancel' },
      {
        text: t('medicines.delete'),
        style: 'destructive',
        onPress: () => void deleteMedication(db, id),
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        refreshControl={control}
        data={data}
        keyExtractor={(row) => row.medications.id}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
            <SummaryCard
              title={
                data.length === 0
                  ? t(`${ns}.band.none`)
                  : data.length === 1
                    ? t(`${ns}.band.one`)
                    : t(`${ns}.band.many`, { n: localizeDigits(data.length) })
              }
              subtitle={data.length === 0 ? t(`${ns}.emptyHint`) : bandNotes.join(' · ')}
            />
          </View>
        }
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
            {task ? <TaskTile size={88} /> : <PillIcon size={88} form="capsule" />}
            <Button
              label={t('medicines.add')}
              onPress={() => nav.navigate(task ? 'addTask' : 'addMedicine')}
            />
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
              ? t(`${ns}.finished`)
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
                  onPress={() => nav.navigate(task ? 'editTask' : 'editMedicine', { id: m.id })}
                  android_ripple={{ color: theme.ripple }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    padding: spacing.md,
                  }}
                >
                  {task ? <TaskTile color={m.color} /> : <PillIcon color={m.color} form={m.form} />}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="heading" numberOfLines={1}>
                      {m.name}
                    </Text>
                    {task ? (
                      s?.doseAmount ? (
                        <Text secondary variant="caption" style={{ fontSize: 14 }}>
                          {s.doseAmount}
                        </Text>
                      ) : null
                    ) : (
                      <Text secondary variant="caption" style={{ fontSize: 14 }}>
                        {t(`form.forms.${m.form}`)}
                        {s ? ` · ${doseLabel(s.doseAmount, s.doseUnit)}` : ''}
                      </Text>
                    )}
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
          onPress={() => nav.navigate(task ? 'addTask' : 'addMedicine')}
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

/** The Medicines tab, called "My plan": medicines, or tasks such as exercise, chosen with a switch. */
export function MedicinesScreen() {
  const t = useT();
  const theme = useTheme();
  const [side, setSide] = useState<ItemKind | 'workout'>('medicine');
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md }}>
        <Segmented
          label={t('plan.switchLabel')}
          dots={false}
          value={side}
          onChange={setSide}
          options={[
            {
              key: 'medicine',
              label: t('plan.medicines'),
              color: theme.primary,
              soft: theme.primarySoft,
            },
            { key: 'task', label: t('plan.tasks'), color: theme.primary, soft: theme.primarySoft },
            {
              key: 'workout',
              label: t('plan.workouts'),
              color: theme.primary,
              soft: theme.primarySoft,
            },
          ]}
        />
      </View>
      {side === 'workout' ? <WorkoutsPane /> : <PlanList key={side} kind={side} />}
    </View>
  );
}
