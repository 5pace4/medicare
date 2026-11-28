import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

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

import { Segmented } from './Segmented';
import { SwipeToDismiss } from './SwipeToDismiss';
import { UndoRow } from './UndoRow';
import { useDeferredDelete } from './use-deferred-delete';
import { severityColor, severitySoftColor } from './severity';
import { radius, spacing, useTheme } from './theme';
import { Button, Card, Chip, Field, Text } from './ui';

/** Quick choices for how long; "Other" opens a box for any number of days. */
const QUICK_DAYS = [0, 1, 2, 3, 5, 7, 14] as const;

const deleteById = (id: string) => deleteSymptom(db, id);

/** How many symptoms show before the rest fold away behind "Show all". */
const PREVIEW_COUNT = 6;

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
  const [custom, setCustom] = useState(
    !(QUICK_DAYS as readonly number[]).includes(Number(initial.days)),
  );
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
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: theme.surfaceAlt,
      }}
    >
      {pasteOpen ? (
        <View style={{ gap: spacing.xs }}>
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
        </View>
      ) : (
        <Field
          label={t('appointment.symptoms.placeholder')}
          value={text}
          onChangeText={setText}
          autoCapitalize="sentences"
          maxLength={200}
        />
      )}

      <View style={{ gap: spacing.xs }}>
        <Text secondary variant="caption" style={{ fontWeight: '600' }}>
          {t('appointment.symptoms.severity')}
        </Text>
        <Segmented
          label={t('appointment.symptoms.severity')}
          value={severity}
          onChange={setSeverity}
          options={SYMPTOM_SEVERITIES.map((s) => ({
            key: s,
            label: t(`appointment.severity.${s}`),
            color: severityColor(theme, s),
            soft: severitySoftColor(theme, s),
          }))}
        />
      </View>

      <View style={{ gap: spacing.xs }}>
        <Text secondary variant="caption" style={{ fontWeight: '600' }}>
          {t('appointment.symptoms.howLong')}
        </Text>
        {/* One scrolling row keeps the form short; "Other" covers any number of days. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.md }}
        >
          {QUICK_DAYS.map((n) => (
            <Chip
              key={n}
              label={durationText(tools, describeDuration(n))}
              selected={!custom && days === n}
              onPress={() => {
                setCustom(false);
                setDaysText(String(n));
              }}
            />
          ))}
          <Chip
            label={t('appointment.symptoms.other')}
            selected={custom}
            onPress={() => setCustom(true)}
          />
        </ScrollView>
        {custom ? (
          <Field
            label={t('appointment.symptoms.days')}
            value={daysText}
            onChangeText={(v) => setDaysText(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
          />
        ) : null}
        {days !== null ? (
          <Text secondary variant="caption">
            {t('appointment.symptoms.since', {
              date: formatLocalDate(startedOnFromDays(days, today), 'full'),
            })}
          </Text>
        ) : null}
      </View>

      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm }}
      >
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
            variant="ghost"
            size="sm"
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
 * Symptoms as one compact card: a row each with a colored edge for how strong, the strength and
 * how long on the right. Strongest first, the rest behind "Show all". Tap a row to edit or delete it.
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
  const [expanded, setExpanded] = useState(false);
  const noted = useLooseSymptoms();

  // Swiping a symptom away hides it at once and deletes it after a few seconds unless undone.
  const { removed, remove, undo } = useDeferredDelete(deleteById);

  // Strongest first (entry order within a strength). Past the first few the rest folds away
  // behind "Show all", so a long list never pushes the page down.
  const live = symptoms.filter((s) => s.id !== removed?.id);
  const ordered = [...SYMPTOM_SEVERITIES]
    .reverse()
    .flatMap((severity) => live.filter((s) => s.severity === severity));
  const shown = expanded ? ordered : ordered.slice(0, PREVIEW_COUNT);
  const visible =
    editingId !== null && !shown.some((s) => s.id === editingId)
      ? [...shown, ...ordered.filter((s) => s.id === editingId)]
      : shown;
  const hidden = ordered.length - visible.length;

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
        <Text variant="heading">{title ?? t('appointment.symptoms.title')}</Text>
        {live.length > 0 ? (
          <Text secondary style={{ fontWeight: '700' }}>
            {localizeDigits(live.length)}
          </Text>
        ) : null}
      </View>
      <Text secondary>
        {hint ??
          (live.length === 0 ? t('appointment.symptoms.empty') : t('appointment.symptoms.hint'))}
      </Text>

      <View>
        {visible.map((s, index) => {
          const duration = durationText(tools, describeDuration(symptomDays(s.startedOn, asOf)));
          const severity = t(`appointment.severity.${s.severity}`);
          const color = severityColor(theme, s.severity);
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
            <SwipeToDismiss
              key={s.id}
              actionLabel={t('appointment.detail.delete')}
              backdrop={theme.dangerSoft}
              confirm={{ title: t('common.confirmDelete', { text: s.text }) }}
              onDismiss={() => remove(s.id, s.text)}
            >
              <Pressable
                accessibilityRole="button"
                // 44dp rows keep the list tight; the extra touch area makes it 48dp.
                hitSlop={{ top: 2, bottom: 2 }}
                accessibilityLabel={`${s.text}, ${severity}, ${duration}`}
                accessibilityHint={t('appointment.symptoms.edit')}
                onPress={() => setEditingId(s.id)}
                android_ripple={{ color: theme.ripple }}
                style={{
                  minHeight: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  paddingVertical: 2,
                  // A thin divider between rows reads easier than space alone.
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: theme.border,
                  backgroundColor: theme.surface,
                }}
              >
                <View
                  style={{
                    width: 4,
                    alignSelf: 'stretch',
                    borderRadius: 2,
                    backgroundColor: color,
                    marginVertical: 2,
                  }}
                />
                <Text numberOfLines={2} style={{ flex: 1, fontWeight: '600' }}>
                  {s.text}
                </Text>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text variant="caption" style={{ color, fontWeight: '700' }}>
                    {severity}
                  </Text>
                  <Text secondary variant="caption">
                    {duration}
                  </Text>
                </View>
              </Pressable>
            </SwipeToDismiss>
          );
        })}
      </View>

      {removed ? <UndoRow label={removed.label} onUndo={undo} /> : null}

      {live.length > 0 && !removed ? (
        <Text secondary variant="caption">
          {t('appointment.symptoms.swipeHint')}
        </Text>
      ) : null}

      {hidden > 0 || expanded ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="ghost"
            size="sm"
            label={
              expanded
                ? t('appointment.symptoms.showLess')
                : t('appointment.symptoms.showAll', { n: localizeDigits(live.length) })
            }
            onPress={() => setExpanded((v) => !v)}
          />
        </View>
      ) : null}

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
