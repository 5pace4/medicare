import { db } from '@/db/client';
import { createMedication } from '@/features/medications';
import { useT } from '@/lib/i18n';
import { enableReminders } from '@/notifications';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { defaultFormValues, MedicineForm } from './MedicineForm';

/** A new task (exercise, a walk, study time): the medicine form without form and dose. */
export function AddTaskScreen(_props: { params: undefined }) {
  const t = useT();
  const nav = useNavigation();
  const timeZone = getDeviceTimeZone();

  return (
    <MedicineForm
      kind="task"
      initial={defaultFormValues(todayLocal(timeZone), 'task')}
      submitLabel={t('tasks.form.save')}
      allowPastStart={false}
      onSubmit={async (data) => {
        await createMedication(db, data, timeZone);
        await enableReminders();
        nav.goBack();
      }}
    />
  );
}
