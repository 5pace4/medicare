import { z } from 'zod';

import { APPOINTMENT_LEAD_OPTIONS, SYMPTOM_SEVERITIES, toAsciiDigits } from '@/domain/appointments';
import { isValidLocalDate, isValidLocalTime } from '@/domain/civil-date';

const localTime = z.string().refine(isValidLocalTime, 'Time must be HH:mm');
const localDate = z.string().refine(isValidLocalDate, 'Date must be YYYY-MM-DD');

const optionalText = (max: number) => z.string().trim().max(max).nullish();

/** Digits, spaces and the usual phone punctuation; Bangla digits become Latin so it can be dialed. */
const phone = z
  .string()
  .trim()
  .max(30)
  .nullish()
  .transform((p) => (p ? toAsciiDigits(p) : p))
  .refine((p) => !p || /^\+?[\d\s().-]{3,}$/.test(p), 'Enter a valid phone number');

/** Form/import validation for a doctor's appointment. */
export const appointmentInputSchema = z.object({
  doctorName: z.string().trim().min(1, 'Enter the doctor or clinic name').max(100),
  specialty: optionalText(100),
  reason: optionalText(200),
  location: optionalText(200),
  address: optionalText(300),
  phone,
  date: localDate,
  time: localTime,
  notes: optionalText(2_000),
  reminders: z
    .array(z.number().refine((n) => (APPOINTMENT_LEAD_OPTIONS as readonly number[]).includes(n)))
    .max(APPOINTMENT_LEAD_OPTIONS.length)
    .default([]),
});

export type AppointmentInput = z.input<typeof appointmentInputSchema>;
export type ParsedAppointmentInput = z.output<typeof appointmentInputSchema>;

export const symptomInputSchema = z.object({
  text: z.string().trim().min(1, 'Describe the symptom').max(200),
  severity: z.enum(SYMPTOM_SEVERITIES),
  startedOn: localDate,
});

export type SymptomInput = z.infer<typeof symptomInputSchema>;
