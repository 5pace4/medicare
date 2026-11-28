import { and, asc, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { AppointmentCard } from '@/components/AppointmentCard';
import { DoseRow } from '@/components/DoseRow';
import { HeaderBand } from '@/components/HeaderBand';
import { MonthCalendar } from '@/components/MonthCalendar';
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
import { useCollapsingHeader } from '@/lib/use-collapsing-header';
import { useGreeting } from '@/lib/use-greeting';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

export function HistoryScreen() {
  const t = useT();
  const { greeting, name } = useGreeting();
  const { scrollY, onScroll } = useCollapsingHeader();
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

  const { data } = useLiveQuery(
    db
      .select()
      .from(doseEvents)
      .where(and(gte(doseEvents.scheduledAt, start), lt(doseEvents.scheduledAt, end)))
      .orderBy(asc(doseEvents.scheduledAt)),
    [start, end],
  );
  const byDay = groupByLocalDate(data, timeZone);

  // Doctor visits that are over (done, missed or cancelled), by day. A missed visit also colors a
  // day that has no doses, so it can be found on the calendar.
  const nav = useNavigation();
  const now = useNow();
  const { data: visits } = useLiveQuery(db.select().from(appointments));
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
      <HeaderBand
        collapse={scrollY}
        greeting={greeting}
        name={name}
        tag={t('tabs.history')}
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
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl }}
      >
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
            selectedVisits.length === 0 ? (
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
                <View style={{ gap: spacing.sm }}>
                  {visibleDoses.map((d) => (
                    <DoseRow key={d.id} dose={d} timeZone={timeZone} />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
