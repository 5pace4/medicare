import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { MedicineSuggestions } from '@/components/MedicineSuggestions';
import { MonthCalendar } from '@/components/MonthCalendar';
import { PillIcon, TaskTile } from '@/components/PillIcon';
import { TimeStepper } from '@/components/TimeStepper';
import {
  DEFAULT_MEDICINE_COLOR,
  MEDICINE_COLORS,
  MIN_TOUCH,
  ON_MEDICINE_COLOR,
  spacing,
  useTheme,
} from '@/components/theme';
import { Button, Card, Chip, Field, Text } from '@/components/ui';
import { addDays, startOfMonth } from '@/domain/civil-date';
import { MAX_DURATION_DAYS, parseDurationDays } from '@/domain/course';
import {
  DOSE_UNIT_BY_FORM,
  MEDICATION_FORMS,
  REPEAT_TYPES,
  type ItemKind,
  type LocalDate,
  type MedicationForm,
  type RepeatType,
} from '@/domain/types';
import { medicationInputSchema, type ParsedMedicationInput } from '@/features/medications';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';

/** Quick choices; any number of days can be typed too. */
const DURATIONS = [3, 5, 7, 14, 30] as const;

/** How the schedule ends: never, after a number of days from the start, or on a picked date. */
export type EndMode = 'ongoing' | 'days' | 'date';

export interface MedicineFormValues {
  name: string;
  form: MedicationForm;
  color: string;
  doseAmount: string;
  times: string[];
  repeatType: RepeatType;
  interval: string;
  weekdays: number[];
  startDate: LocalDate;
  endMode: EndMode;
  /** Typed number of days, used when endMode is 'days'. */
  durationDays: string;
  endDate: LocalDate;
  /** True once an end date was really chosen (never guessed), used when endMode is 'date'. */
  endPicked: boolean;
}

export function defaultFormValues(
  today: LocalDate,
  kind: ItemKind = 'medicine',
): MedicineFormValues {
  const task = kind === 'task';
  return {
    name: '',
    form: task ? 'other' : 'tablet',
    color: DEFAULT_MEDICINE_COLOR,
    // A task's target is optional free text such as "30 min"; a medicine always has a dose.
    doseAmount: task ? '' : '1',
    times: [task ? '07:00' : '08:00'],
    repeatType: 'daily',
    interval: '2',
    weekdays: [],
    startDate: today,
    endMode: 'ongoing',
    durationDays: '7',
    endDate: today,
    endPicked: false,
  };
}

const dateLabel = (date: LocalDate) => formatLocalDate(date, 'full');

function Label({ children }: { children: string }) {
  return (
    <Text secondary variant="caption" style={{ fontWeight: '600' }}>
      {children}
    </Text>
  );
}

/** Shared by Add and Edit. Calls `onSubmit` with validated data; the caller persists it. */
export function MedicineForm({
  initial,
  submitLabel,
  allowPastStart,
  kind = 'medicine',
  onSubmit,
}: {
  initial: MedicineFormValues;
  submitLabel: string;
  /** Edit may keep a start date in the past; Add may not pick one. */
  allowPastStart: boolean;
  /** A task is a medicine without form or dose: a name, an optional target and a schedule. */
  kind?: ItemKind;
  onSubmit: (data: ParsedMedicationInput) => Promise<void>;
}) {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();
  const task = kind === 'task';
  const timeZone = getDeviceTimeZone();
  const today = todayLocal(timeZone);
  const tomorrow = addDays(today, 1);

  const [name, setName] = useState(initial.name);
  // Suggestions appear only after the person types, not for a medicine being edited as it is.
  const [typed, setTyped] = useState(false);
  const [form, setForm] = useState(initial.form);
  const [color, setColor] = useState(initial.color);
  const [doseAmount, setDoseAmount] = useState(initial.doseAmount);
  const [times, setTimes] = useState(initial.times);
  const [repeatType, setRepeatType] = useState(initial.repeatType);
  const [interval, setInterval] = useState(initial.interval);
  const [weekdays, setWeekdays] = useState(initial.weekdays);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [endMode, setEndMode] = useState(initial.endMode);
  const [durationDays, setDurationDays] = useState(initial.durationDays);
  const [endDate, setEndDate] = useState(initial.endDate);
  const [endPicked, setEndPicked] = useState(initial.endPicked);
  const [openCalendar, setOpenCalendar] = useState<'start' | 'end' | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(initial.startDate));
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const days = parseDurationDays(durationDays);
  const intervalDays = parseDurationDays(interval);
  const effectiveEnd =
    endMode === 'days'
      ? days === null
        ? null
        : addDays(startDate, days - 1)
      : endMode === 'date' && endPicked
        ? endDate
        : null;

  const toggleCalendar = (which: 'start' | 'end') => {
    if (openCalendar === which) {
      setOpenCalendar(null);
      return;
    }
    setCalendarMonth(startOfMonth(which === 'start' ? startDate : endDate));
    setOpenCalendar(which);
  };

  const save = async () => {
    // Never guess an end date: a course must end when the person said, or not at all.
    if (repeatType === 'interval' && intervalDays === null) {
      setErrors([t('form.intervalInvalid', { max: localizeDigits(MAX_DURATION_DAYS) })]);
      return;
    }
    if (endMode === 'days' && days === null) {
      setErrors([t('form.daysInvalid', { max: localizeDigits(MAX_DURATION_DAYS) })]);
      return;
    }
    if (endMode === 'date' && !endPicked) {
      setErrors([t('form.endDateMissing')]);
      return;
    }
    const parsed = medicationInputSchema.safeParse({
      name,
      kind,
      form: task ? 'other' : form,
      color,
      schedule: {
        times: repeatType === 'prn' ? [] : times,
        repeatType,
        repeatInterval: intervalDays ?? 1,
        weekdays,
        doseAmount,
        doseUnit: task ? null : DOSE_UNIT_BY_FORM[form],
        startDate,
        endDate: effectiveEnd,
      },
    });
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => i.message));
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSubmit(parsed.data);
    } catch {
      setErrors([t('common.error')]);
      setSaving(false);
    }
  };

  const toggleWeekday = (d: number) =>
    setWeekdays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.lg,
          gap: spacing.md,
        }}
      >
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            {task ? (
              <TaskTile color={color} size={56} />
            ) : (
              <PillIcon color={color} form={form} size={56} />
            )}
            <Text variant="heading" style={{ flex: 1 }}>
              {t(task ? 'tasks.form.details' : 'form.details')}
            </Text>
          </View>
          <Field
            label={t(task ? 'tasks.form.name' : 'form.name')}
            placeholder={t(task ? 'tasks.form.namePlaceholder' : 'form.namePlaceholder')}
            value={name}
            onChangeText={(text) => {
              setName(text);
              setTyped(true);
            }}
          />
          {task || !typed ? null : (
            <MedicineSuggestions
              name={name}
              form={form}
              onPick={(entry) => {
                setName(entry.name);
                setForm(entry.form);
                setTyped(false);
              }}
            />
          )}

          {task ? null : (
            <>
              <Label>{t('form.form')}</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {MEDICATION_FORMS.map((f) => (
                  <Chip
                    key={f}
                    label={t(`form.forms.${f}`)}
                    selected={form === f}
                    onPress={() => setForm(f)}
                  />
                ))}
              </View>
            </>
          )}

          <Label>{t('form.color')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {MEDICINE_COLORS.map((c) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={`${t('form.color')} ${c}`}
                accessibilityState={{ selected: c === color }}
                onPress={() => setColor(c)}
                style={{
                  width: MIN_TOUCH,
                  height: MIN_TOUCH,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: c,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: c === color ? 3 : 0,
                    borderColor: theme.surface,
                    elevation: c === color ? 3 : 0,
                  }}
                >
                  {c === color ? <CheckIcon color={ON_MEDICINE_COLOR} size={16} /> : null}
                </View>
              </Pressable>
            ))}
          </View>

          <Field
            label={t(task ? 'tasks.form.target' : 'form.doseAmount')}
            placeholder={task ? t('tasks.form.targetPlaceholder') : undefined}
            value={doseAmount}
            onChangeText={setDoseAmount}
            maxLength={20}
            keyboardType={task ? 'default' : 'numbers-and-punctuation'}
          />
        </Card>

        <Card>
          <Text variant="heading">{t('form.schedule')}</Text>

          <Label>{t('form.repeat')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {REPEAT_TYPES.filter((r) => !task || r !== 'prn').map((r) => (
              <Chip
                key={r}
                label={t(`form.repeatTypes.${r}`)}
                selected={repeatType === r}
                onPress={() => setRepeatType(r)}
              />
            ))}
          </View>

          {repeatType === 'interval' ? (
            <Field
              label={t('form.interval')}
              value={interval}
              onChangeText={setInterval}
              keyboardType="number-pad"
            />
          ) : null}

          {repeatType === 'weekdays' ? (
            <>
              <Label>{t('form.weekdays')}</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <Chip
                    key={d}
                    label={t(`form.weekdayShort.${d}`)}
                    selected={weekdays.includes(d)}
                    onPress={() => toggleWeekday(d)}
                  />
                ))}
              </View>
            </>
          ) : null}

          {repeatType !== 'prn' ? (
            <>
              <Label>{t('form.times')}</Label>
              <View style={{ gap: spacing.sm }}>
                {times.map((time, i) => (
                  <TimeStepper
                    key={i}
                    label={t('form.time', { n: localizeDigits(i + 1) })}
                    value={time}
                    onChange={(next) => setTimes((cur) => cur.map((x, j) => (j === i ? next : x)))}
                    onRemove={
                      times.length > 1
                        ? () => setTimes((cur) => cur.filter((_, j) => j !== i))
                        : undefined
                    }
                  />
                ))}
              </View>
              <Button
                variant="secondary"
                size="sm"
                label={t('form.addTime')}
                onPress={() => setTimes((cur) => [...cur, '20:00'])}
              />
            </>
          ) : null}

          <Label>{t('form.startsOn')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Chip
              label={t('form.startToday')}
              selected={startDate === today}
              onPress={() => {
                setStartDate(today);
                setOpenCalendar(null);
              }}
            />
            <Chip
              label={t('form.startTomorrow')}
              selected={startDate === tomorrow}
              onPress={() => {
                setStartDate(tomorrow);
                setOpenCalendar(null);
              }}
            />
            <Chip
              label={t('form.pickDate')}
              selected={openCalendar === 'start' || (startDate !== today && startDate !== tomorrow)}
              onPress={() => toggleCalendar('start')}
            />
          </View>
          <Text secondary>{dateLabel(startDate)}</Text>
          {openCalendar === 'start' ? (
            <MonthCalendar
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              selected={startDate}
              today={today}
              minDate={allowPastStart ? undefined : today}
              onSelect={(date) => {
                setStartDate(date);
                setOpenCalendar(null);
              }}
            />
          ) : null}

          <Label>{t('form.duration')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Chip
              label={t('form.ongoing')}
              selected={endMode === 'ongoing'}
              onPress={() => {
                setEndMode('ongoing');
                setOpenCalendar(null);
              }}
            />
            {DURATIONS.map((d) => (
              <Chip
                key={d}
                label={t('form.days', { n: localizeDigits(d) })}
                selected={endMode === 'days' && days === d}
                onPress={() => {
                  setEndMode('days');
                  setDurationDays(String(d));
                  setOpenCalendar(null);
                }}
              />
            ))}
            <Chip
              label={t('form.pickEndDate')}
              selected={endMode === 'date'}
              onPress={() => {
                setEndMode('date');
                if (openCalendar === 'end') {
                  setOpenCalendar(null);
                } else {
                  // Open on the month the course starts in, so a short course is one tap away.
                  setCalendarMonth(startOfMonth(endPicked ? endDate : startDate));
                  setOpenCalendar('end');
                }
              }}
            />
          </View>
          {endMode === 'days' ? (
            <Field
              label={t('form.durationDays')}
              value={durationDays}
              onChangeText={(text) => setDurationDays(text.replace(/\D/g, '').slice(0, 3))}
              keyboardType="number-pad"
              maxLength={3}
            />
          ) : null}
          {endMode === 'date' && !endPicked ? (
            <Text secondary>{t('form.endDateMissing')}</Text>
          ) : null}
          {effectiveEnd ? (
            <Text secondary>
              {t('form.endsOn')}: {dateLabel(effectiveEnd)}
            </Text>
          ) : null}
          {openCalendar === 'end' ? (
            <MonthCalendar
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              selected={endPicked ? endDate : null}
              today={today}
              minDate={startDate}
              onSelect={(date) => {
                setEndDate(date);
                setEndPicked(true);
                setOpenCalendar(null);
              }}
            />
          ) : null}
        </Card>
      </ScrollView>
      <View
        style={{
          backgroundColor: theme.surface,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          padding: spacing.md,
          paddingBottom: spacing.md + insets.bottom,
          gap: spacing.sm,
        }}
      >
        {errors.map((e) => (
          <Text
            key={e}
            accessibilityRole="alert"
            style={{ color: theme.danger, fontWeight: '600' }}
          >
            {e}
          </Text>
        ))}
        <Button label={submitLabel} onPress={() => void save()} disabled={saving} />
      </View>
    </View>
  );
}
