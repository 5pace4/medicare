import { and, asc, eq, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { DayStrip } from '@/components/DayStrip';
import { DoseCheckRow } from '@/components/DoseRow';
import { HeroCard } from '@/components/HeroCard';
import { PlusIcon } from '@/components/icons';
import { BackupNudge } from '@/components/BackupNudge';
import { SoonVisits } from '@/components/SoonVisits';
import { ReminderBanner } from '@/components/ReminderBanner';
import { PillIcon } from '@/components/PillIcon';
import { spacing, useTheme } from '@/components/theme';
import { Button, Card, Fab, Text } from '@/components/ui';
import { db } from '@/db/client';
import { doseEvents, medications, type DoseEventRow } from '@/db/schema';
import {
  dayStatus,
  groupByLocalDate,
  periodOfHour,
  summarize,
  type DayPeriod,
} from '@/domain/adherence';
import { countdown } from '@/domain/appointments';
import { addDays } from '@/domain/civil-date';
import { instantToLocalTime, localDayBounds } from '@/domain/time';
import { countdownText, useTextTools } from '@/features/appointments';
import { setDoseStatus } from '@/features/doses';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

const PERIODS: DayPeriod[] = ['morning', 'afternoon', 'evening', 'night'];

type DoseSection =
  | { kind: 'period'; period: DayPeriod; data: DoseEventRow[] }
  | { kind: 'missed'; data: DoseEventRow[] }
  | { kind: 'done'; data: DoseEventRow[] };

export function TodayScreen() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const tools = useTextTools();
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
    db
      .select({ id: medications.id })
      .from(medications)
      .where(eq(medications.kind, 'medicine'))
      .limit(1),
  );

  // Medicines drive the progress ring, the day dots and the sections. Tasks have their own
  // section below, so a skipped walk never lowers a medicine score.
  const medicineRows = useMemo(() => data.filter((d) => d.kindSnapshot !== 'task'), [data]);
  const taskRows = useMemo(() => data.filter((d) => d.kindSnapshot === 'task'), [data]);
  const byDay = useMemo(() => groupByLocalDate(medicineRows, timeZone), [medicineRows, timeZone]);
  const tasksToday = useMemo(
    () => groupByLocalDate(taskRows, timeZone).get(selected) ?? [],
    [taskRows, timeZone, selected],
  );
  const tasksDone = tasksToday.filter((d) => d.status === 'taken').length;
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

  const allDone = summary.total > 0 && summary.taken === summary.total;
  const setStatus = (id: string, status: 'taken' | 'skipped' | 'pending') =>
    void setDoseStatus(db, id, status);

  const noMedicines = anyMedicine.length === 0;

  // The big card: progress ring, the next dose in words, one button to take it.
  const when = nextOpen ? countdownText(tools, countdown(nextOpen.scheduledAt, now, timeZone)) : '';
  const hero = {
    progress: summary.total > 0 ? summary.taken / summary.total : null,
    ringLabel: `${localizeDigits(summary.taken)}/${localizeDigits(summary.total)}`,
    eyebrow: nextOpen ? t('today.nextDose', { when }) : undefined,
    title: nextOpen
      ? nextOpen.medicationNameSnapshot
      : summary.total === 0
        ? noMedicines
          ? t('today.empty')
          : t('today.emptyToday')
        : allDone
          ? t('today.allDone')
          : t('today.progress', {
              taken: localizeDigits(summary.taken),
              total: localizeDigits(summary.total),
            }),
    subtitle: nextOpen
      ? `${localizeDigits(instantToLocalTime(nextOpen.scheduledAt, timeZone))} · ${localizeDigits(nextOpen.doseAmountSnapshot)}`
      : summary.total === 0
        ? t('today.emptyHint')
        : '',
    action: nextOpen
      ? { label: t('today.markTaken'), onPress: () => setStatus(nextOpen.id, 'taken') }
      : null,
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ gap: spacing.md, paddingTop: spacing.md, paddingBottom: 120 }}
      >
        <DayStrip today={today} selected={selected} onSelect={setSelected} statuses={statuses} />
        <HeroCard {...hero} done={allDone} />
        <ReminderBanner inset />
        <BackupNudge inset />
        <SoonVisits inset />

        {sections.map((section) => {
          const missed = section.kind === 'missed';
          const title =
            section.kind === 'period'
              ? t(`period.${section.period}`)
              : section.kind === 'missed'
                ? t('today.missedSection')
                : t('today.completedSection');
          return (
            <View
              key={section.kind === 'period' ? section.period : section.kind}
              style={{ gap: spacing.sm, paddingHorizontal: spacing.md }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
                <Text
                  accessibilityRole="header"
                  style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: missed ? theme.danger : theme.text,
                  }}
                >
                  {title}
                </Text>
                {section.kind !== 'period' ? (
                  <Text secondary style={{ fontWeight: '600' }}>
                    {localizeDigits(section.data.length)}
                  </Text>
                ) : null}
              </View>
              <Card
                style={{
                  paddingVertical: 2,
                  gap: 0,
                  backgroundColor: missed ? theme.dangerSoft : theme.surface,
                  borderColor: missed ? theme.dangerSoft : theme.border,
                }}
              >
                {section.data.map((dose, index) => (
                  <DoseCheckRow
                    key={dose.id}
                    dose={dose}
                    timeZone={timeZone}
                    first={index === 0}
                    onSetStatus={setStatus}
                  />
                ))}
              </Card>
            </View>
          );
        })}

        {tasksToday.length > 0 ? (
          <View style={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
              <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '600' }}>
                {t('today.tasksSection')}
              </Text>
              <Text secondary style={{ fontWeight: '600' }}>
                {t('today.tasksProgress', {
                  done: localizeDigits(tasksDone),
                  total: localizeDigits(tasksToday.length),
                })}
              </Text>
            </View>
            <Card style={{ paddingVertical: 2, gap: 0 }}>
              {tasksToday.map((dose, index) => (
                <DoseCheckRow
                  key={dose.id}
                  dose={dose}
                  timeZone={timeZone}
                  first={index === 0}
                  onSetStatus={setStatus}
                />
              ))}
            </Card>
          </View>
        ) : null}

        {sections.length === 0 && tasksToday.length === 0 ? (
          <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.lg }}>
            <PillIcon size={88} />
            {noMedicines ? (
              <Button label={t('today.emptyAction')} onPress={() => nav.navigate('addMedicine')} />
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      {!noMedicines ? (
        <Fab label={t('today.add')} bottom={spacing.md} onPress={() => nav.navigate('addMedicine')}>
          <PlusIcon color={theme.onPrimary} size={24} />
        </Fab>
      ) : null}
    </View>
  );
}
