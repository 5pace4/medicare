import { and, asc, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppointmentCard } from '@/components/AppointmentCard';
import { DoseRow } from '@/components/DoseRow';
import { SummaryCard } from '@/components/SummaryCard';
import { MonthCalendar } from '@/components/MonthCalendar';
import { usePullRefresh } from '@/components/PullRefresh';
import { spacing, useTheme } from '@/components/theme';
import { Card, Chip, Text } from '@/components/ui';
import { db } from '@/db/client';
import { appointments, doseEvents } from '@/db/schema';
import {
  adherencePercent,
  currentStreak,
  dayStatus,
  groupByLocalDate,
  summarize,
} from '@/domain/adherence';
import { appointmentState } from '@/domain/appointments';
import { addDays, compareLocalDates, endOfMonth, startOfMonth } from '@/domain/civil-date';
import { localDayBounds } from '@/domain/time';
import type { LocalDate } from '@/domain/types';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

export function HistoryScreen() {
  const t = useT();
  const theme = useTheme();
  const timeZone = getDeviceTimeZone();
  const today = useTodayLocal();
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [selected, setSelected] = useState<LocalDate>(today);
  const [filter, setFilter] = useState<'all' | 'taken' | 'skipped' | 'missed'>('all');

  // One query covers the shown month and the last 90 days (stats and streak).
  const monthEnd = endOfMonth(month);
  const from = compareLocalDates(month, addDays(today, -89)) < 0 ? month : addDays(today, -89);
  const to = compareLocalDates(monthEnd, today) > 0 ? monthEnd : today;
  const start = localDayBounds(from, timeZone).start;
  const end = localDayBounds(to, timeZone).end;

  const { control, tick } = usePullRefresh();
  const { data } = useLiveQuery(
    db
      .select()
      .from(doseEvents)
      .where(and(gte(doseEvents.scheduledAt, start), lt(doseEvents.scheduledAt, end)))
      .orderBy(asc(doseEvents.scheduledAt)),
    [start, end, tick],
  );
  // Adherence, the streak and the calendar colors are about medicines only; the tasks of the
  // chosen day are listed apart below.
  const byDay = groupByLocalDate(
    data.filter((d) => d.kindSnapshot !== 'task'),
    timeZone,
  );
  const taskDays = groupByLocalDate(
    data.filter((d) => d.kindSnapshot === 'task'),
    timeZone,
  );

  // Doctor visits that are over (done, missed or cancelled), by day. A missed visit also colors a
  // day that has no doses, so it can be found on the calendar.
  const nav = useNavigation();
  const now = useNow();
  const { data: visits } = useLiveQuery(db.select().from(appointments), [tick]);
  const pastVisits = new Map<LocalDate, typeof visits>();
  const missedVisitDays = new Set<LocalDate>();
  for (const v of visits) {
    const state = appointmentState(v, now, timeZone);
    if (state === 'upcoming') continue;
    pastVisits.set(v.date, [...(pastVisits.get(v.date) ?? []), v]);
    if (state === 'missed') missedVisitDays.add(v.date);
  }

  const last30 = Array.from({ length: 30 }, (_, i) => byDay.get(addDays(today, -i)) ?? []).flat();
  const adherence = adherencePercent(last30);
  const streak = currentStreak(byDay, today);

  const legend = [
    ['complete', theme.success],
    ['partial', theme.warning],
    ['missed', theme.danger],
    ['upcoming', theme.primary],
  ] as const;

  const selectedDoses = byDay.get(selected) ?? [];
  const selectedTasks = taskDays.get(selected) ?? [];
  const selectedVisits = pastVisits.get(selected) ?? [];
  const counts = summarize(selectedDoses);
  const filters = [
    ['all', counts.total],
    ['taken', counts.taken],
    ['skipped', counts.skipped],
    ['missed', counts.missed],
  ] as const;
  const visibleDoses =
    filter === 'all' ? selectedDoses : selectedDoses.filter((d) => d.status === filter);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        refreshControl={control}
        contentContainerStyle={{
          gap: spacing.md,
          paddingTop: spacing.md,
          paddingBottom: spacing.xl,
        }}
      >
        <SummaryCard
          title={
            adherence === null
              ? t('history.noData')
              : `${localizeDigits(adherence)}% ${t('history.adherence')}`
          }
          subtitle={
            adherence === null
              ? t('history.band.none')
              : t('history.band.sub', {
                  taken: localizeDigits(summarize(last30).taken),
                  streak: localizeDigits(streak),
                })
          }
          progress={adherence === null ? null : adherence / 100}
        />
        <View style={{ paddingHorizontal: spacing.md, gap: spacing.md }}>
          <Card>
            <MonthCalendar
              month={month}
              onMonthChange={setMonth}
              selected={selected}
              today={today}
              onSelect={setSelected}
              statusOf={(d) => {
                const status = dayStatus(byDay.get(d) ?? []);
                return status === 'none' && missedVisitDays.has(d) ? 'missed' : status;
              }}
              maxDate={today}
            />
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.md,
                paddingTop: spacing.sm,
              }}
            >
              {legend.map(([key, color]) => (
                <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View
                    style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }}
                  />
                  <Text secondary variant="caption">
                    {t(`history.legend.${key}`)}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          <Text variant="heading" style={{ paddingTop: spacing.sm }}>
            {formatLocalDate(selected, 'weekdayMonthDay')}
          </Text>
          {selectedVisits.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Text
                secondary
                variant="caption"
                style={{ fontWeight: '700', textTransform: 'uppercase' }}
              >
                {t('history.visits')}
              </Text>
              {selectedVisits.map((v) => (
                <AppointmentCard
                  key={v.id}
                  appointment={v}
                  counts={{ symptoms: 0, questions: 0 }}
                  now={now}
                  timeZone={timeZone}
                  onPress={() => nav.navigate('appointment', { id: v.id })}
                />
              ))}
            </View>
          ) : null}
          {selectedDoses.length === 0 ? (
            selectedVisits.length === 0 && selectedTasks.length === 0 ? (
              <Text secondary>{t('history.selectedEmpty')}</Text>
            ) : null
          ) : (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {filters.map(([key, count]) => (
                  <Chip
                    key={key}
                    label={`${t(`history.filter.${key}`)} ${localizeDigits(count)}`}
                    selected={filter === key}
                    onPress={() => setFilter(key)}
                  />
                ))}
              </View>
              {visibleDoses.length === 0 ? (
                <Text secondary>{t('history.filterEmpty')}</Text>
              ) : (
                <Card style={{ paddingVertical: 2, gap: 0 }}>
                  {visibleDoses.map((d, i) => (
                    <DoseRow key={d.id} dose={d} timeZone={timeZone} first={i === 0} />
                  ))}
                </Card>
              )}
            </>
          )}
          {selectedTasks.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Text
                secondary
                variant="caption"
                style={{ fontWeight: '700', textTransform: 'uppercase' }}
              >
                {t('history.tasks')}
              </Text>
              <Card style={{ paddingVertical: 2, gap: 0 }}>
                {selectedTasks.map((d, i) => (
                  <DoseRow key={d.id} dose={d} timeZone={timeZone} first={i === 0} />
                ))}
              </Card>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
