import { spacing } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { createAppointment, useAppointmentDetail, useLooseSymptoms } from '@/features/appointments';
import { getDoctor, specialtyName } from '@/features/doctors';
import i18n, { useT } from '@/lib/i18n';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';
import { enableReminders } from '@/notifications';

import { AppointmentForm, defaultAppointmentValues } from './AppointmentForm';

/** New visit, or a follow-up that starts from the doctor details of an earlier one. */
export function AddAppointmentScreen({
  params,
}: {
  params: { followUpOf: string | null; doctor?: { id: string; place: number } };
}) {
  const t = useT();
  const nav = useNavigation();
  const source = useAppointmentDetail(params.followUpOf ?? '');
  const noted = useLooseSymptoms();

  // The form keeps its own state from the first render, so wait for the earlier visit to load.
  if (params.followUpOf !== null && source === undefined) {
    return (
      <Text secondary style={{ padding: spacing.md }}>
        {t('common.loading')}
      </Text>
    );
  }

  const base = defaultAppointmentValues(todayLocal(getDeviceTimeZone()));
  const listed = params.doctor ? getDoctor(params.doctor.id) : undefined;
  const listedPlace = listed?.places[params.doctor?.place ?? 0];
  const initial = listed
    ? {
        ...base,
        doctorName: i18n.language === 'bn' && listed.nameBn ? listed.nameBn : listed.nameEn,
        specialty: specialtyName(listed.specialtyId, i18n.language),
        location: listedPlace?.hospital ?? '',
        address: listedPlace?.address ?? '',
        phone: listedPlace?.phone ?? '',
      }
    : source
      ? {
          ...base,
          doctorName: source.doctorName,
          specialty: source.specialty ?? '',
          location: source.location ?? '',
          address: source.address ?? '',
          phone: source.phone ?? '',
          reminders: source.remindersJson,
        }
      : base;
  const carryOver =
    source && source.symptoms.length + source.questions.filter((q) => !q.asked).length > 0
      ? {
          symptoms: source.symptoms.length,
          questions: source.questions.filter((q) => !q.asked).length,
        }
      : null;

  return (
    <AppointmentForm
      initial={initial}
      submitLabel={t('appointment.form.save')}
      allowPast={false}
      carryOver={carryOver}
      noted={noted}
      onSubmit={async (data, choices) => {
        const id = await createAppointment(db, data, Date.now(), {
          carryOverFrom: choices.carryOver ? (params.followUpOf ?? undefined) : undefined,
          attachSymptomIds: choices.attachNotedIds,
        });
        // Asked in context, right after the first reminder-bearing visit exists.
        if (data.reminders.length > 0) await enableReminders();
        // Straight to the visit, where the symptoms and questions are written down.
        nav.replace('appointment', { id });
      }}
    />
  );
}
