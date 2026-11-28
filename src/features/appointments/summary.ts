import { describeDuration, symptomDays } from '@/domain/appointments';
import type { LocalDate } from '@/domain/types';
import type { MedicationWithSchedule } from '@/features/medications';

import { durationText, type TextTools } from './format';
import type { AppointmentDetail } from './repository';

export interface SummaryInput {
  appointment: AppointmentDetail;
  medicines: readonly MedicationWithSchedule[];
  /** Day the symptom days are counted to: today, or the visit date once it has passed. */
  asOf: LocalDate;
  today: LocalDate;
  tools: TextTools & { date: (date: LocalDate) => string };
}

const bullet = (line: string) => `• ${line}`;

function medicineLine(m: MedicationWithSchedule, { t, digits }: TextTools): string {
  const strength = [m.strengthValue, m.strengthUnit].filter(Boolean).join(' ');
  const name = strength ? `${m.name} ${strength}` : m.name;
  const s = m.schedule;
  if (!s) return name;
  const dose = [s.doseAmount, s.doseUnit].filter(Boolean).join(' ');
  const when =
    s.repeatType === 'prn'
      ? t('medicines.asNeeded')
      : s.timesJson.map((time) => digits(time)).join(', ');
  return `${name} — ${[dose, when].filter(Boolean).join(' · ')}`;
}

/**
 * Plain text to show the doctor or send to family: who and when, the symptoms with how long and
 * how bad, the questions, and the medicines taken now (the doctor always asks). Shared through
 * the system share sheet, so nothing leaves the phone unless the person chooses to send it.
 */
export function buildVisitSummary(input: SummaryInput): string {
  const { appointment: a, medicines, asOf, today, tools } = input;
  const { t, digits, date } = tools;
  const lines: string[] = [];

  const doctor = a.specialty ? `${a.doctorName} (${a.specialty})` : a.doctorName;
  lines.push(t('appointment.summary.visit', { doctor }));
  lines.push(t('appointment.summary.when', { date: date(a.date), time: digits(a.time) }));
  if (a.location) lines.push(a.location);
  if (a.address) lines.push(a.address);
  if (a.reason) lines.push(t('appointment.summary.reason', { reason: a.reason }));

  if (a.symptoms.length > 0) {
    lines.push('', t('appointment.summary.symptoms'));
    for (const s of a.symptoms) {
      const days = symptomDays(s.startedOn, asOf);
      const label = describeDuration(days);
      const how =
        label.unit === 'today'
          ? t('appointment.summary.startedToday')
          : t('appointment.summary.for', { duration: durationText(tools, label) });
      lines.push(bullet(`${s.text} — ${t(`appointment.severity.${s.severity}`)}, ${how}`));
    }
  }

  if (a.questions.length > 0) {
    lines.push('', t('appointment.summary.questions'));
    for (const q of a.questions) {
      lines.push(bullet(q.text));
      if (q.answer) lines.push(`  ${t('appointment.summary.answer', { answer: q.answer })}`);
    }
  }

  const current = medicines.filter((m) => !m.schedule?.endDate || m.schedule.endDate >= today);
  if (current.length > 0) {
    lines.push('', t('appointment.summary.medicines'));
    for (const m of current) lines.push(bullet(medicineLine(m, tools)));
  }

  if (a.notes) lines.push('', t('appointment.summary.notes'), a.notes);
  if (a.visitNotes) lines.push('', t('appointment.summary.visitNotes'), a.visitNotes);

  return lines.join('\n');
}
