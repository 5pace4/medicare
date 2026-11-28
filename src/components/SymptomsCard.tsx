import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { db } from '@/db/client';
import type { SymptomRow } from '@/db/schema';
import {
  describeDuration,
  MAX_SYMPTOM_DAYS,
  parseSymptomLines,
  startedOnFromDays,
  SYMPTOM_SEVERITIES,
  symptomDays,
  type SymptomSeverity,
} from '@/domain/appointments';
import type { LocalDate } from '@/domain/types';
import {
  addSymptoms,
  attachSymptoms,
  deleteSymptom,
  durationText,
  updateSymptom,
  useLooseSymptoms,
  useTextTools,
} from '@/features/appointments';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { TrashIcon } from './icons';
import { SeverityBadge } from './SeverityBadge';
import { MIN_TOUCH, radius, spacing, useTheme } from './theme';
import { Badge, Button, Card, Chip, Field, Text } from './ui';

/** Quick choices for how long; the number box takes anything else. */
const QUICK_DAYS = [0, 1, 2, 3, 5, 7, 14] as const;

function parseDays(text: string): number | null {
  if (text === '') return null;
  const n = Number(text);
  return n >= 0 && n <= MAX_SYMPTOM_DAYS ? n : null;
}

interface ComposerValues {
  text: string;
  severity: SymptomSeverity;
  days: string;
}

/** Writes one symptom: what, how strong, for how long. Used to add and to edit. */
function SymptomComposer({
  initial,
  today,
  submitLabel,
  onSubmit,
  onCancel,
  cancelLabel,
  onPasteSubmit,
}: {
  initial: ComposerValues;
  today: LocalDate;
  submitLabel: string;
  onSubmit: (v: { text: string; severity: SymptomSeverity; days: number }) => Promise<void>;
  onCancel?: () => void;
  cancelLabel?: string;
  /** Add mode only: adds a pasted list, one symptom per line. */
  onPasteSubmit?: (
    lines: ReturnType<typeof parseSymptomLines>,
    severity: SymptomSeverity,
    days: number,
  ) => Promise<void>;
}) {
  const t = useT();
  const theme = useTheme();
  const tools = useTextTools();
  const [text, setText] = useState(initial.text);
  const [severity, setSeverity] = useState(initial.severity);
  const [daysText, setDaysText] = useState(initial.days);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [busy, setBusy] = useState(false);

  const days = parseDays(daysText);
  const lines = pasteOpen ? parseSymptomLines(pasteText) : [];

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } finally {
      setBusy(false);
    }
  };

  const submit = () =>
    run(async () => {
      if (days === null || text.trim() === '') return;
      await onSubmit({ text, severity, days });
      setText('');
      setSeverity('mild');
    });

  const submitPaste = () =>
    run(async () => {
      if (days === null || lines.length === 0 || !onPasteSubmit) return;
      await onPasteSubmit(lines, severity, days);
      setPasteText('');
      setPasteOpen(false);
    });

  return (
    <View
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: theme.surfaceAlt,
      }}
    >
      {pasteOpen ? (
        <>
          <Field
            label={t('appointment.symptoms.paste')}
            placeholder={t('appointment.symptoms.pastePlaceholder')}
            value={pasteText}
            onChangeText={setPasteText}
            multiline
            autoFocus
          />
          <Text secondary variant="caption">
            {t('appointment.symptoms.pasteHint')}
          </Text>
        </>
      ) : (
        <Field
          label={t('appointment.symptoms.placeholder')}
          value={text}
          onChangeText={setText}
          autoCapitalize="sentences"
          maxLength={200}
        />
      )}

      <Text secondary variant="caption" style={{ fontWeight: '600' }}>
        {t('appointment.symptoms.severity')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {SYMPTOM_SEVERITIES.map((s) => (
          <Chip
            key={s}
            label={t(`appointment.severity.${s}`)}
            selected={severity === s}
            onPress={() => setSeverity(s)}
          />
        ))}
      </View>

      <Text secondary variant="caption" style={{ fontWeight: '600' }}>
        {t('appointment.symptoms.howLong')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {QUICK_DAYS.map((n) => (
          <Chip
            key={n}
            label={durationText(tools, describeDuration(n))}
            selected={days === n}
            onPress={() => setDaysText(String(n))}
          />
        ))}
      </View>
      <Field
        label={t('appointment.symptoms.days')}
        value={daysText}
        onChangeText={(v) => setDaysText(v.replace(/\D/g, '').slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
      />
      {days !== null ? (
        <Text secondary variant="caption">
          {t('appointment.symptoms.since', {
            date: formatLocalDate(startedOnFromDays(days, today), 'full'),
          })}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {pasteOpen ? (
          <Button
            label={t(
              lines.length === 1
                ? 'appointment.symptoms.pasteAddOne'
                : 'appointment.symptoms.pasteAdd',
              { n: localizeDigits(lines.length) },
            )}
            onPress={() => void submitPaste()}
            disabled={busy || days === null || lines.length === 0}
          />
        ) : (
          <Button
            label={submitLabel}
            onPress={() => void submit()}
            disabled={busy || days === null || text.trim() === ''}
          />
        )}
        {onCancel ? (
          <Button
            variant="ghost"
            label={cancelLabel ?? t('appointment.symptoms.cancelEdit')}
            onPress={onCancel}
          />
        ) : null}
        {onPasteSubmit ? (
          <Button
            variant="secondary"
            label={
              pasteOpen ? t('appointment.symptoms.hidePaste') : t('appointment.symptoms.paste')
            }
            onPress={() => setPasteOpen((open) => !open)}
          />
        ) : null}
      </View>
    </View>
  );
}

/**
 * Symptoms as one card of bullets, each with how strong and for how long. Tap a bullet to edit it.
 * `appointmentId` null is the list of symptoms noted before any visit. `asOf` is the day the days
 * are counted to: today, or the visit date once the visit is over.
 */
export function SymptomsCard({
  appointmentId,
  symptoms,
  today,
  asOf,
  title,
  hint,
  startOpen = false,
}: {
  appointmentId: string | null;
  symptoms: readonly SymptomRow[];
  today: LocalDate;
  asOf: LocalDate;
  title?: string;
  hint?: string;
  /** Whether the form to add a symptom starts open (otherwise behind an "Add symptom" button). */
  startOpen?: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  const tools = useTextTools();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(startOpen);
  const noted = useLooseSymptoms();

  return (
    <Card>
      <Text variant="heading">{title ?? t('appointment.symptoms.title')}</Text>
      <Text secondary>
        {hint ??
          (symptoms.length === 0
            ? t('appointment.symptoms.empty')
            : t('appointment.symptoms.hint'))}
      </Text>

      {symptoms.map((s, index) => {
        const duration = durationText(tools, describeDuration(symptomDays(s.startedOn, asOf)));
        if (s.id === editingId) {
          return (
            <SymptomComposer
              key={s.id}
              initial={{
                text: s.text,
                severity: s.severity,
                days: String(symptomDays(s.startedOn, today)),
              }}
              today={today}
              submitLabel={t('appointment.symptoms.save')}
              onCancel={() => setEditingId(null)}
              onSubmit={async (v) => {
                await updateSymptom(db, s.id, {
                  text: v.text,
                  severity: v.severity,
                  startedOn: startedOnFromDays(v.days, today),
                });
                setEditingId(null);
              }}
            />
          );
        }
        return (
          <View
            key={s.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: theme.border,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${s.text}, ${t(`appointment.severity.${s.severity}`)}, ${duration}`}
              accessibilityHint={t('appointment.symptoms.edit')}
              onPress={() => setEditingId(s.id)}
              android_ripple={{ color: theme.ripple }}
              style={{
                flex: 1,
                flexDirection: 'row',
                gap: spacing.sm,
                paddingVertical: spacing.sm,
                minHeight: MIN_TOUCH,
              }}
            >
              <Text style={{ fontWeight: '800', lineHeight: 22 }}>•</Text>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text>{s.text}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  <SeverityBadge severity={s.severity} />
                  <Badge label={duration} tone="neutral" />
                </View>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('appointment.symptoms.remove')}: ${s.text}`}
              onPress={() => void deleteSymptom(db, s.id)}
              android_ripple={{ color: theme.ripple, borderless: true }}
              style={{
                width: MIN_TOUCH,
                alignSelf: 'stretch',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TrashIcon color={theme.danger} size={22} />
            </Pressable>
          </View>
        );
      })}

      {appointmentId !== null && noted.length > 0 ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="secondary"
            size="sm"
            label={t('appointment.symptoms.addFromNotes', { n: localizeDigits(noted.length) })}
            onPress={() =>
              void attachSymptoms(
                db,
                appointmentId,
                noted.map((n) => n.id),
              )
            }
          />
        </View>
      ) : null}

      {editingId !== null ? null : adding ? (
        <SymptomComposer
          initial={{ text: '', severity: 'mild', days: '0' }}
          today={today}
          submitLabel={t('appointment.symptoms.add')}
          cancelLabel={t('appointment.symptoms.closeComposer')}
          onCancel={() => setAdding(false)}
          onSubmit={async (v) => {
            await addSymptoms(db, appointmentId, [
              { text: v.text, severity: v.severity, startedOn: startedOnFromDays(v.days, today) },
            ]);
          }}
          onPasteSubmit={async (lines, severity, days) => {
            await addSymptoms(
              db,
              appointmentId,
              lines.map((l) => ({
                text: l.text,
                severity,
                startedOn: startedOnFromDays(l.days ?? days, today),
              })),
            );
          }}
        />
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="secondary"
            label={t('appointment.symptoms.add')}
            onPress={() => setAdding(true)}
          />
        </View>
      )}
    </Card>
  );
}
