import { db } from '@/db/client';
import { createMedication } from '@/features/medications';
import { useT } from '@/lib/i18n';
import { enableReminders } from '@/notifications';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { defaultFormValues, MedicineForm } from './MedicineForm';

export function AddMedicineScreen(_props: { params: undefined }) {
  const t = useT();
  const nav = useNavigation();
  const timeZone = getDeviceTimeZone();

  return (
    <MedicineForm
      initial={defaultFormValues(todayLocal(timeZone))}
      submitLabel={t('form.save')}
      allowPastStart={false}
      onSubmit={async (data) => {
        await createMedication(db, data, timeZone);
        // Asked in context, right after the first schedule exists (not on cold start).
        await enableReminders();
        nav.goBack();
      }}
    />
  );
}
