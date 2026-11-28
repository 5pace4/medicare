import { asc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { db } from '@/db/client';
import {
  appointmentQuestions,
  appointmentSymptoms,
  appointments,
  type SymptomRow,
} from '@/db/schema';

import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import type { TextTools } from './format';
import type { AppointmentDetail } from './repository';

/**
 * One visit with its symptoms and questions, kept live. `undefined` until the first read,
 * `null` when the visit does not exist (deleted, or a stale notification link).
 */
export function useAppointmentDetail(id: string): AppointmentDetail | null | undefined {
  const visit = useLiveQuery(db.select().from(appointments).where(eq(appointments.id, id)), [id]);
  const symptoms = useLiveQuery(
    db
      .select()
      .from(appointmentSymptoms)
      .where(eq(appointmentSymptoms.appointmentId, id))
      .orderBy(asc(appointmentSymptoms.position)),
    [id],
  );
  const questions = useLiveQuery(
    db
      .select()
      .from(appointmentQuestions)
      .where(eq(appointmentQuestions.appointmentId, id))
      .orderBy(asc(appointmentQuestions.position)),
    [id],
  );

  const loaded =
    visit.updatedAt !== undefined &&
    symptoms.updatedAt !== undefined &&
    questions.updatedAt !== undefined;
  const row = visit.data[0];

  return useMemo(() => {
    if (!loaded) return undefined;
    return row ? { ...row, symptoms: symptoms.data, questions: questions.data } : null;
  }, [loaded, row, symptoms.data, questions.data]);
}

/** Translation and digit helpers for the text builders, stable between renders. */
export function useTextTools(): TextTools {
  const t = useT();
  return useMemo(
    () => ({ t: (key, options) => (options ? t(key, options) : t(key)), digits: localizeDigits }),
    [t],
  );
}

/** Symptoms noted without a visit, in the order they were written. Live. */
export function useLooseSymptoms(): SymptomRow[] {
  const { data } = useLiveQuery(
    db
      .select()
      .from(appointmentSymptoms)
      .where(isNull(appointmentSymptoms.appointmentId))
      .orderBy(asc(appointmentSymptoms.position)),
  );
  return data;
}
