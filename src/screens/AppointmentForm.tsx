import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { ChevronIcon } from '@/components/icons';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TimeStepper } from '@/components/TimeStepper';
import { MIN_TOUCH, spacing, useTheme } from '@/components/theme';
import { Button, Card, Chip, Field, Text } from '@/components/ui';
import {
  APPOINTMENT_LEAD_OPTIONS,
  appointmentInstant,
  DEFAULT_APPOINTMENT_LEADS,
} from '@/domain/appointments';
import { addDays, startOfMonth } from '@/domain/civil-date';
import type { LocalDate } from '@/domain/types';
import { appointmentInputSchema, type ParsedAppointmentInput } from '@/features/appointments';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';

export interface AppointmentFormValues {
  doctorName: string;
  specialty: string;
  reason: string;
  location: string;
  address: string;
  phone: string;
  date: LocalDate;
  time: string;
  notes: string;
  reminders: number[];
}

export function defaultAppointmentValues(today: LocalDate): AppointmentFormValues {
  return {
    doctorName: '',
    specialty: '',
    reason: '',
    location: '',
    address: '',
    phone: '',
    date: addDays(today, 1),
    time: '10:00',
    notes: '',
    reminders: [...DEFAULT_APPOINTMENT_LEADS],
  };
}

function Label({ children }: { children: string }) {
  return (
    <Text secondary variant="caption" style={{ fontWeight: '600' }}>
      {children}
    </Text>
  );
}

/** Shared by Add and Edit. Calls `onSubmit` with validated data; the caller persists it. */
export function AppointmentForm({
  initial,
  submitLabel,
  allowPast,
  carryOver,
  noted = [],
  onSubmit,
}: {
  initial: AppointmentFormValues;
  submitLabel: string;
  /** Edit may keep a visit that has already happened; Add may not pick the past. */
  allowPast: boolean;
  /** For a follow-up: what can be copied from the last visit. */
  carryOver?: { symptoms: number; questions: number } | null;
  /** Symptoms noted before this visit. None is added unless the person ticks it: the visit may be for someone else. */
  noted?: readonly { id: string; text: string }[];
  onSubmit: (
    data: ParsedAppointmentInput,
    choices: { carryOver: boolean; attachNotedIds: string[] },
  ) => Promise<void>;
}) {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();
  const timeZone = getDeviceTimeZone();
  const today = todayLocal(timeZone);
  const tomorrow = addDays(today, 1);

  const [values, setValues] = useState(initial);
  const [copyItems, setCopyItems] = useState(true);
  // Nothing is ticked at first: a noted symptom joins a visit only when the person says so.
  const [pickedIds, setPickedIds] = useState<ReadonlySet<string>>(new Set());
  const [showCalendar, setShowCalendar] = useState(false);
  // Rarely needed fields stay out of the way unless the visit already has some.
  const [moreOpen, setMoreOpen] = useState(
    [
      initial.specialty,
      initial.reason,
      initial.location,
      initial.address,
      initial.phone,
      initial.notes,
    ].some((v) => v.trim() !== ''),
  );
  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(initial.date));
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof AppointmentFormValues>(key: K, value: AppointmentFormValues[K]) =>
    setValues((cur) => ({ ...cur, [key]: value }));

  const toggleLead = (minutes: number) =>
    set(
      'reminders',
      values.reminders.includes(minutes)
        ? values.reminders.filter((m) => m !== minutes)
        : [...values.reminders, minutes],
    );

  const save = async () => {
    if (values.doctorName.trim() === '') {
      setErrors([t('appointment.form.doctorMissing')]);
      return;
    }
    if (!allowPast && appointmentInstant(values, timeZone) <= Date.now()) {
      setErrors([t('appointment.form.timePast')]);
      return;
    }
    const parsed = appointmentInputSchema.safeParse(values);
    if (!parsed.success) {
      const phoneBad = parsed.error.issues.some((i) => i.path[0] === 'phone');
      setErrors(
        phoneBad ? [t('appointment.form.phoneInvalid')] : parsed.error.issues.map((i) => i.message),
      );
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      await onSubmit(parsed.data, {
        carryOver: copyItems && !!carryOver,
        attachNotedIds: noted.filter((n) => pickedIds.has(n.id)).map((n) => n.id),
      });
    } catch {
      setErrors([t('common.error')]);
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.md }}
      >
        <Card>
          <Field
            label={t('appointment.form.doctor')}
            placeholder={t('appointment.form.doctorPlaceholder')}
            value={values.doctorName}
            onChangeText={(v) => set('doctorName', v)}
            autoCapitalize="words"
          />
        </Card>

        <Card>
          <Text variant="heading">{t('appointment.form.when')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Chip
              label={t('form.startToday')}
              selected={values.date === today}
              onPress={() => {
                set('date', today);
                setShowCalendar(false);
              }}
            />
            <Chip
              label={t('form.startTomorrow')}
              selected={values.date === tomorrow}
              onPress={() => {
                set('date', tomorrow);
                setShowCalendar(false);
              }}
            />
            <Chip
              label={t('form.pickDate')}
              selected={showCalendar || (values.date !== today && values.date !== tomorrow)}
              onPress={() => {
                setCalendarMonth(startOfMonth(values.date));
                setShowCalendar((open) => !open);
              }}
            />
          </View>
          <Text secondary>{formatLocalDate(values.date, 'full')}</Text>
          {showCalendar ? (
            <MonthCalendar
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              selected={values.date}
              today={today}
              minDate={allowPast ? undefined : today}
              onSelect={(date) => {
                set('date', date);
                setShowCalendar(false);
              }}
            />
          ) : null}
          <TimeStepper
            label={t('appointment.form.time')}
            value={values.time}
            onChange={(time) => set('time', time)}
          />
        </Card>

        <Card>
          <Text variant="heading">{t('appointment.form.reminders')}</Text>
          <Label>{t('appointment.form.remindersHint')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {APPOINTMENT_LEAD_OPTIONS.map((minutes) => (
              <Chip
                key={minutes}
                label={t(`appointment.form.leads.${minutes}`)}
                selected={values.reminders.includes(minutes)}
                onPress={() => toggleLead(minutes)}
              />
            ))}
          </View>
          {values.reminders.length === 0 ? (
            <Text secondary>{t('appointment.form.noReminders')}</Text>
          ) : null}
        </Card>

        <Card>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: moreOpen }}
            accessibilityLabel={t('appointment.form.moreDetails')}
            onPress={() => setMoreOpen((open) => !open)}
            android_ripple={{ color: theme.ripple }}
            style={{
              minHeight: MIN_TOUCH,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="heading">{t('appointment.form.moreDetails')}</Text>
              {moreOpen ? null : (
                <Text secondary variant="caption">
                  {t('appointment.form.moreDetailsHint')}
                </Text>
              )}
            </View>
            <ChevronIcon
              color={theme.textSecondary}
              size={11}
              direction={moreOpen ? 'up' : 'down'}
            />
          </Pressable>
          {moreOpen ? (
            <>
              <Field
                label={t('appointment.form.specialty')}
                placeholder={t('appointment.form.specialtyPlaceholder')}
                value={values.specialty}
                onChangeText={(v) => set('specialty', v)}
                autoCapitalize="words"
              />
              <Field
                label={t('appointment.form.reason')}
                placeholder={t('appointment.form.reasonPlaceholder')}
                value={values.reason}
                onChangeText={(v) => set('reason', v)}
                autoCapitalize="sentences"
              />
              <Field
                label={t('appointment.form.place')}
                value={values.location}
                onChangeText={(v) => set('location', v)}
                autoCapitalize="words"
              />
              <Field
                label={t('appointment.form.address')}
                placeholder={t('appointment.form.addressPlaceholder')}
                value={values.address}
                onChangeText={(v) => set('address', v)}
                autoCapitalize="words"
              />
              <Field
                label={t('appointment.form.phone')}
                value={values.phone}
                onChangeText={(v) => set('phone', v)}
                keyboardType="phone-pad"
              />
              <Field
                label={t('appointment.form.notes')}
                placeholder={t('appointment.form.notesPlaceholder')}
                value={values.notes}
                onChangeText={(v) => set('notes', v)}
                multiline
                autoCapitalize="sentences"
              />
            </>
          ) : null}
        </Card>

        {noted.length > 0 ? (
          <Card>
            <Text variant="heading">{t('appointment.form.fromNotes')}</Text>
            <Text secondary>{t('appointment.form.fromNotesBody')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {noted.map((n) => {
                const picked = pickedIds.has(n.id);
                return (
                  <Chip
                    key={n.id}
                    label={picked ? `✓ ${n.text}` : n.text}
                    selected={picked}
                    onPress={() =>
                      setPickedIds((cur) => {
                        const next = new Set(cur);
                        if (!next.delete(n.id)) next.add(n.id);
                        return next;
                      })
                    }
                  />
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                variant="ghost"
                size="sm"
                label={t('appointment.form.selectAll')}
                onPress={() => setPickedIds(new Set(noted.map((n) => n.id)))}
              />
              <Button
                variant="ghost"
                size="sm"
                label={t('appointment.form.selectNone')}
                onPress={() => setPickedIds(new Set())}
              />
            </View>
          </Card>
        ) : null}

        {carryOver ? (
          <Card>
            <Text variant="heading">{t('appointment.form.carryOver')}</Text>
            <Text secondary>
              {t('appointment.form.carryOverBody', {
                symptoms: t(
                  carryOver.symptoms === 1
                    ? 'appointment.symptomCountOne'
                    : 'appointment.symptomCount',
                  { n: localizeDigits(carryOver.symptoms) },
                ),
                questions: t(
                  carryOver.questions === 1
                    ? 'appointment.questionCountOne'
                    : 'appointment.questionCount',
                  { n: localizeDigits(carryOver.questions) },
                ),
              })}
            </Text>
            <View style={{ flexDirection: 'row' }}>
              <Chip
                label={t('appointment.form.carryOver')}
                selected={copyItems}
                onPress={() => setCopyItems((v) => !v)}
              />
            </View>
          </Card>
        ) : null}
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
