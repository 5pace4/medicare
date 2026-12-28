import { and, asc, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { DayStrip } from '@/components/DayStrip';
import { DoseCheckRow } from '@/components/DoseRow';
import { HeroCard } from '@/components/HeroCard';
import { PlusIcon } from '@/components/icons';
import { AddChooser } from '@/components/AddChooser';
import { BackupNudge } from '@/components/BackupNudge';
import { SoonVisits } from '@/components/SoonVisits';
import { ReminderBanner } from '@/components/ReminderBanner';
import { PillIcon } from '@/components/PillIcon';
import { usePullRefresh } from '@/components/PullRefresh';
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
  const { control, tick } = usePullRefresh();
  const [selected, setSelected] = useState(today);
  const [choosing, setChoosing] = useState(false);

  const rangeStart = localDayBounds(addDays(today, -6), timeZone).start;
  const rangeEnd = localDayBounds(addDays(today, 7), timeZone).end;
  const { data } = useLiveQuery(
    db
      .select()
      .from(doseEvents)
      .where(and(gte(doseEvents.scheduledAt, rangeStart), lt(doseEvents.scheduledAt, rangeEnd)))
      .orderBy(asc(doseEvents.scheduledAt)),
    [rangeStart, rangeEnd, tick],
  );
  const { data: anyItem } = useLiveQuery(
    db.select({ id: medications.id }).from(medications).limit(1),
    [tick],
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

  // The big card follows the medicines of the day. On a day that has only tasks it follows the
  // tasks instead, so the first thing on the screen is never "nothing scheduled" over a task.
  const heroTasks = doses.length === 0 && tasksToday.length > 0;
  const heroRows = heroTasks ? tasksToday : doses;
  const heroSummary = summarize(heroRows);

  const nextOpen = isToday
    ? heroRows.find(
        (d) => (d.status === 'pending' || d.status === 'snoozed') && d.scheduledAt >= now,
      )
    : undefined;

  const allDone = heroSummary.total > 0 && heroSummary.taken === heroSummary.total;
  const setStatus = (id: string, status: 'taken' | 'skipped' | 'pending') =>
    void setDoseStatus(db, id, status);

  const noItems = anyItem.length === 0;

  // The big card: progress ring, the next item in words, one button to mark it.
  const when = nextOpen ? countdownText(tools, countdown(nextOpen.scheduledAt, now, timeZone)) : '';
  const counts = {
    taken: localizeDigits(heroSummary.taken),
    done: localizeDigits(heroSummary.taken),
    total: localizeDigits(heroSummary.total),
  };
  const nextAmount = nextOpen ? localizeDigits(nextOpen.doseAmountSnapshot) : '';
  const hero = {
    progress: heroSummary.total > 0 ? heroSummary.taken / heroSummary.total : null,
    ringLabel: `${counts.taken}/${counts.total}`,
    eyebrow: nextOpen ? t(heroTasks ? 'today.nextTask' : 'today.nextDose', { when }) : undefined,
    title: nextOpen
      ? nextOpen.medicationNameSnapshot
      : heroSummary.total === 0
        ? noItems
          ? t('today.empty')
          : t('today.emptyToday')
        : allDone
          ? t(heroTasks ? 'today.allTasksDone' : 'today.allDone')
          : t(heroTasks ? 'today.tasksProgressTitle' : 'today.progress', counts),
    subtitle: nextOpen
      ? [localizeDigits(instantToLocalTime(nextOpen.scheduledAt, timeZone)), nextAmount]
          .filter(Boolean)
          .join(' · ')
      : heroSummary.total === 0 && noItems
        ? t('today.emptyHint')
        : '',
    action: nextOpen
      ? {
          label: t(heroTasks ? 'today.markDone' : 'today.markTaken'),
          onPress: () => setStatus(nextOpen.id, 'taken'),
        }
      : null,
  };

  // With medicines on the card, one more line says how the tasks of the day are going.
  const tasksLine =
    !heroTasks && tasksToday.length > 0
      ? t('today.tasksLine', {
          done: localizeDigits(tasksDone),
          total: localizeDigits(tasksToday.length),
        })
      : '';
  const heroSubtitle = [hero.subtitle, tasksLine].filter(Boolean).join('\n');

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        refreshControl={control}
        contentContainerStyle={{ gap: spacing.md, paddingTop: spacing.md, paddingBottom: 120 }}
      >
        <DayStrip today={today} selected={selected} onSelect={setSelected} statuses={statuses} />
        <HeroCard {...hero} subtitle={heroSubtitle} done={allDone} />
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
            {noItems ? (
              <>
                <Button
                  label={t('today.emptyAction')}
                  onPress={() => nav.navigate('addMedicine')}
                />
                <Button
                  variant="secondary"
                  label={t('today.emptyActionTask')}
                  onPress={() => nav.navigate('addTask')}
                />
              </>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      <AddChooser
        visible={choosing}
        onClose={() => setChoosing(false)}
        onMedicine={() => {
          setChoosing(false);
          nav.navigate('addMedicine');
        }}
        onHabit={() => {
          setChoosing(false);
          nav.navigate('addTask');
        }}
      />
      {!noItems ? (
        <Fab label={t('today.addAny')} bottom={spacing.md} onPress={() => setChoosing(true)}>
          <PlusIcon color={theme.onPrimary} size={24} />
        </Fab>
      ) : null}
    </View>
  );
}
