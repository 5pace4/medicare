import { z } from 'zod';

import { isValidLocalDate, isValidLocalTime } from '@/domain/civil-date';
import { ITEM_KINDS, MEAL_RELATIONS, MEDICATION_FORMS, REPEAT_TYPES } from '@/domain/types';

const localTime = z.string().refine(isValidLocalTime, 'Time must be HH:mm');
const localDate = z.string().refine(isValidLocalDate, 'Date must be YYYY-MM-DD');

/** Form/import validation for creating a medicine together with its schedule. */
export const medicationInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100),
    kind: z.enum(ITEM_KINDS).default('medicine'),
    form: z.enum(MEDICATION_FORMS).default('tablet'),
    strengthValue: z.string().trim().max(20).nullish(),
    strengthUnit: z.string().trim().max(20).nullish(),
    notes: z.string().trim().max(500).nullish(),
    color: z.string().max(20).nullish(),
    stockCount: z.number().int().min(0).nullish(),
    schedule: z.object({
      times: z.array(localTime).max(12),
      repeatType: z.enum(REPEAT_TYPES),
      repeatInterval: z.number().int().min(1).max(365).default(1),
      weekdays: z.array(z.number().int().min(1).max(7)).default([]),
      // A task may have no target at all; a medicine always has a dose (checked below).
      doseAmount: z.string().trim().max(20).default('1'),
      doseUnit: z.string().trim().max(20).nullish(),
      mealRelation: z.enum(MEAL_RELATIONS).default('none'),
      startDate: localDate,
      endDate: localDate.nullable().default(null),
    }),
  })
  .superRefine((v, ctx) => {
    const s = v.schedule;
    if (s.repeatType !== 'prn' && s.times.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['schedule', 'times'],
        message: 'Add at least one time',
      });
    }
    if (v.kind === 'medicine' && s.doseAmount === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['schedule', 'doseAmount'],
        message: 'Enter the dose amount',
      });
    }
    if (s.repeatType === 'weekdays' && s.weekdays.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['schedule', 'weekdays'],
        message: 'Pick at least one weekday',
      });
    }
    if (s.endDate !== null && s.endDate < s.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['schedule', 'endDate'],
        message: 'End date must not be before start date',
      });
    }
  });

export type MedicationInput = z.input<typeof medicationInputSchema>;
export type ParsedMedicationInput = z.output<typeof medicationInputSchema>;
