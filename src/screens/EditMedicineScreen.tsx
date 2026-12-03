import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { DEFAULT_MEDICINE_COLOR, spacing } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { medications, schedules } from '@/db/schema';
import { updateMedication } from '@/features/medications';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, todayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { defaultFormValues, MedicineForm, type MedicineFormValues } from './MedicineForm';

export function EditMedicineScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const timeZone = getDeviceTimeZone();

  const { data } = useLiveQuery(
    db
      .select()
      .from(medications)
      .leftJoin(schedules, eq(schedules.medicationId, medications.id))
      .where(eq(medications.id, params.id))
      .limit(1),
    [params.id],
  );
  const row = data[0];

  if (!row) {
    // Loading the first result, or the medicine was deleted while this screen was open.
    return (
      <Text secondary style={{ padding: spacing.md }}>
        {t('common.loading')}
      </Text>
    );
  }

  const m = row.medications;
  const s = row.schedules;
  const base = defaultFormValues(todayLocal(timeZone), m.kind);
  const initial: MedicineFormValues = {
    ...base,
    name: m.name,
    form: m.form,
    color: m.color ?? DEFAULT_MEDICINE_COLOR,
    ...(s
      ? {
          doseAmount: s.doseAmount,
          times: s.timesJson.length > 0 ? s.timesJson : base.times,
          repeatType: s.repeatType,
          interval: String(s.repeatInterval),
          weekdays: s.weekdaysJson,
          startDate: s.startDate,
          endMode: s.endDate ? ('date' as const) : ('ongoing' as const),
          endDate: s.endDate ?? s.startDate,
          endPicked: s.endDate !== null,
        }
      : {}),
  };

  return (
    // Keyed by id so the form state is initialized once from the loaded medicine.
    <MedicineForm
      key={m.id}
      kind={m.kind}
      initial={initial}
      submitLabel={t('form.saveChanges')}
      allowPastStart
      onSubmit={async (input) => {
        await updateMedication(db, m.id, input, timeZone);
        nav.goBack();
      }}
    />
  );
}
