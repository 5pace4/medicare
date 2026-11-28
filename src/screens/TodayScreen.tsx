import { and, asc, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';

import { DayStrip } from '@/components/DayStrip';
import { DoseRow } from '@/components/DoseRow';
import { Header } from '@/components/Header';
import { SettingsButton } from '@/components/SettingsButton';
import { PlusIcon } from '@/components/icons';
import { BackupNudge } from '@/components/BackupNudge';
import { NextVisitCard } from '@/components/NextVisitCard';
import { ReminderBanner } from '@/components/ReminderBanner';
import { PillIcon } from '@/components/PillIcon';
import { radius, spacing, useRaised, useTheme, withAlpha } from '@/components/theme';
import { Button, Fab, ProgressBar, Text } from '@/components/ui';
import { db } from '@/db/client';
import { doseEvents, medications, type DoseEventRow } from '@/db/schema';
import {
  dayStatus,
  groupByLocalDate,
  periodOfHour,
  summarize,
  type DayPeriod,
} from '@/domain/adherence';
import { addDays } from '@/domain/civil-date';
import { instantToLocalTime, localDayBounds } from '@/domain/time';
import { setDoseStatus } from '@/features/doses';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

const PERIODS: DayPeriod[] = ['morning', 'afternoon', 'evening', 'night'];

/** Clock span of each period (matches periodOfHour), shown next to its name. */
const PERIOD_SPAN: Record<DayPeriod, string> = {
  morning: '05:00 – 11:59',
  afternoon: '12:00 – 16:59',
  evening: '17:00 – 20:59',
  night: '21:00 – 04:59',
};

type DoseSection =
  | { kind: 'period'; period: DayPeriod; data: DoseEventRow[] }
  | { kind: 'missed'; data: DoseEventRow[] }
  | { kind: 'done'; data: DoseEventRow[] };

export function TodayScreen() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised(2);
  const timeZone = getDeviceTimeZone();
  const today = useTodayLocal();
  const now = useNow();
  const [selected, setSelected] = useState(today);

  const rangeStart = localDayBounds(addDays(today, -6), timeZone).start;
  const rangeEnd = localDayBounds(addDays(today, 7), timeZone).end;
  const { data } = useLiveQuery(
    db
      .select()
      .from(doseEvents)
      .where(and(gte(doseEvents.scheduledAt, rangeStart), lt(doseEvents.scheduledAt, rangeEnd)))
      .orderBy(asc(doseEvents.scheduledAt)),
    [rangeStart, rangeEnd],
  );
  const { data: anyMedicine } = useLiveQuery(
    db.select({ id: medications.id }).from(medications).limit(1),
  );

  const byDay = useMemo(() => groupByLocalDate(data, timeZone), [data, timeZone]);
  const statuses = useMemo(() => {
    const map = new Map<string, ReturnType<typeof dayStatus>>();
    for (const [date, list] of byDay) map.set(date, dayStatus(list));
    return map;
  }, [byDay]);

  const doses = useMemo(() => byDay.get(selected) ?? [], [byDay, selected]);
  const summary = summarize(doses);
  const isToday = selected === today;

  // Upcoming doses first, grouped by time of day; missed ones next (highlighted); done last.
  const sections = useMemo((): DoseSection[] => {
    const groups = new Map<DayPeriod, DoseEventRow[]>();
    const missed: DoseEventRow[] = [];
    const done: DoseEventRow[] = [];
    for (const d of doses) {
      if (d.status === 'missed') missed.push(d);
      else if (d.status === 'taken' || d.status === 'skipped') done.push(d);
      else {
        const hour = Number(instantToLocalTime(d.scheduledAt, timeZone).slice(0, 2));
        const p = periodOfHour(hour);
        groups.set(p, [...(groups.get(p) ?? []), d]);
      }
    }
    return [
      ...PERIODS.filter((p) => groups.has(p)).map((p): DoseSection => ({
        kind: 'period',
        period: p,
        data: groups.get(p)!,
      })),
      ...(missed.length > 0 ? [{ kind: 'missed', data: missed } satisfies DoseSection] : []),
      ...(done.length > 0 ? [{ kind: 'done', data: done } satisfies DoseSection] : []),
    ];
  }, [doses, timeZone]);

  const nextOpen = isToday
    ? doses.find((d) => (d.status === 'pending' || d.status === 'snoozed') && d.scheduledAt >= now)
    : undefined;

  const hourNow = Number(instantToLocalTime(now, timeZone).slice(0, 2));
  const greeting = t(`greeting.${periodOfHour(hourNow)}`);

  const allDone = summary.total > 0 && summary.taken === summary.total;
  const setStatus = (id: string, status: 'taken' | 'skipped' | 'pending') =>
    void setDoseStatus(db, id, status);

  const header = (
    <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
      <Header
        large
        title={greeting}
        subtitle={formatLocalDate(today, 'weekdayMonthDay')}
        right={<SettingsButton />}
      />
      <DayStrip today={today} selected={selected} onSelect={setSelected} statuses={statuses} />
      <ReminderBanner inset />
      <BackupNudge inset />
      <NextVisitCard inset />

      {summary.total > 0 ? (
        <View style={{ paddingHorizontal: spacing.md }}>
          <View
            style={[
              {
                backgroundColor: allDone ? theme.success : theme.primary,
                borderRadius: radius.lg,
                padding: spacing.lg,
                gap: spacing.sm,
              },
              raised,
            ]}
          >
            <Text variant="title" style={{ color: theme.onPrimary }}>
              {allDone
                ? t('today.allDone')
                : t('today.progress', {
                    taken: localizeDigits(summary.taken),
                    total: localizeDigits(summary.total),
                  })}
            </Text>
            <ProgressBar
              value={summary.taken / summary.total}
              color={theme.onPrimary}
              track={withAlpha(theme.onPrimary, 0.28)}
            />
            <Text style={{ color: theme.onPrimary }}>
              {allDone
                ? t('today.allDoneHint')
                : nextOpen
                  ? t('today.next', {
                      name: nextOpen.medicationNameSnapshot,
                      time: localizeDigits(instantToLocalTime(nextOpen.scheduledAt, timeZone)),
                    })
                  : t('today.keepGoing')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );

  const noMedicines = anyMedicine.length === 0;

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={sections}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: 96, flexGrow: 1 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        renderSectionHeader={({ section }) => {
          const missed = section.kind === 'missed';
          const title =
            section.kind === 'period'
              ? t(`period.${section.period}`)
              : section.kind === 'missed'
                ? t('today.missedSection')
                : t('today.completedSection');
          const color = missed ? theme.danger : theme.textSecondary;
          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                paddingHorizontal: spacing.md,
                paddingTop: spacing.lg,
                paddingBottom: spacing.sm,
              }}
            >
              <Text
                accessibilityRole="header"
                variant="caption"
                style={{
                  color,
                  fontSize: 14,
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                {title}
                {section.kind === 'period' ? '' : ` · ${localizeDigits(section.data.length)}`}
              </Text>
              {section.kind === 'period' ? (
                <Text secondary variant="caption">
                  {localizeDigits(PERIOD_SPAN[section.period])}
                </Text>
              ) : null}
            </View>
          );
        }}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: spacing.md }}>
            <DoseRow dose={item} timeZone={timeZone} onSetStatus={setStatus} />
          </View>
        )}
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
            <PillIcon size={88} />
            <Text variant="heading">{noMedicines ? t('today.empty') : t('today.emptyToday')}</Text>
            <Text secondary style={{ textAlign: 'center' }}>
              {t('today.emptyHint')}
            </Text>
            {noMedicines ? (
              <Button label={t('today.emptyAction')} onPress={() => nav.navigate('addMedicine')} />
            ) : null}
          </View>
        }
      />
      {!noMedicines ? (
        <Fab label={t('today.add')} bottom={spacing.md} onPress={() => nav.navigate('addMedicine')}>
          <PlusIcon color={theme.onPrimary} size={24} />
        </Fab>
      ) : null}
    </View>
  );
}
