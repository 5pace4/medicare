import { spacing } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { updateAppointment, useAppointmentDetail } from '@/features/appointments';
import { useT } from '@/lib/i18n';
import { useNavigation } from '@/navigation/navigation';
import { enableReminders } from '@/notifications';

import { AppointmentForm } from './AppointmentForm';

export function EditAppointmentScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const visit = useAppointmentDetail(params.id);

  if (!visit) {
    // Loading the first result, or the visit was deleted while this screen was open.
    return (
      <Text secondary style={{ padding: spacing.md }}>
        {visit === null ? t('appointment.notFound') : t('common.loading')}
      </Text>
    );
  }

  return (
    <AppointmentForm
      initial={{
        doctorName: visit.doctorName,
        specialty: visit.specialty ?? '',
        reason: visit.reason ?? '',
        location: visit.location ?? '',
        address: visit.address ?? '',
        phone: visit.phone ?? '',
        date: visit.date,
        time: visit.time,
        notes: visit.notes ?? '',
        reminders: visit.remindersJson,
      }}
      submitLabel={t('form.saveChanges')}
      allowPast
      onSubmit={async (data) => {
        await updateAppointment(db, params.id, data);
        if (data.reminders.length > 0) await enableReminders();
        nav.goBack();
      }}
    />
  );
}
