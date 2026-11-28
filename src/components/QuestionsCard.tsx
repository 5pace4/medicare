import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { db } from '@/db/client';
import type { QuestionRow } from '@/db/schema';
import {
  addQuestions,
  deleteQuestion,
  setQuestionAnswer,
  setQuestionAsked,
} from '@/features/appointments';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { CheckIcon } from './icons';
import { SwipeToDismiss } from './SwipeToDismiss';
import { spacing, useTheme } from './theme';
import { UndoRow } from './UndoRow';
import { useDeferredDelete } from './use-deferred-delete';
import { Button, Card, Field, Text } from './ui';

const deleteById = (id: string) => deleteQuestion(db, id);

/** One line of the checklist: a box to tick, the question, and the answer under it when written. */
function QuestionItem({
  question: q,
  first,
  editing,
  onEdit,
  onRemove,
}: {
  question: QuestionRow;
  first: boolean;
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onRemove: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const [answer, setAnswer] = useState(q.answer ?? '');

  return (
    <SwipeToDismiss
      actionLabel={t('appointment.detail.delete')}
      backdrop={theme.dangerSoft}
      confirm={{ title: t('common.confirmDelete', { text: q.text }) }}
      onDismiss={onRemove}
    >
      <View
        style={{
          backgroundColor: theme.surface,
          // A thin divider between lines reads easier than space alone.
          borderTopWidth: first ? 0 : 1,
          borderTopColor: theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: q.asked }}
            accessibilityLabel={`${q.text}. ${
              q.asked
                ? t('appointment.questions.markNotAsked')
                : t('appointment.questions.markAsked')
            }`}
            onPress={() => void setQuestionAsked(db, q.id, !q.asked)}
            // The box is small to keep the list tight; the touch area is still 48dp.
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
            android_ripple={{ color: theme.ripple, borderless: true }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: q.asked ? theme.success : theme.textSecondary,
                backgroundColor: q.asked ? theme.success : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {q.asked ? <CheckIcon color={theme.onPrimary} size={14} /> : null}
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={q.text}
            accessibilityHint={t('appointment.questions.answerLabel')}
            onPress={() => onEdit(!editing)}
            android_ripple={{ color: theme.ripple }}
            hitSlop={{ top: 4, bottom: 4 }}
            style={{ flex: 1, minHeight: 40, justifyContent: 'center', paddingVertical: 4 }}
          >
            <Text
              numberOfLines={2}
              style={{
                color: q.asked ? theme.textSecondary : theme.text,
                textDecorationLine: q.asked ? 'line-through' : 'none',
              }}
            >
              {q.text}
            </Text>
            {q.answer && !editing ? (
              <Text secondary variant="caption" numberOfLines={3}>
                {q.answer}
              </Text>
            ) : null}
          </Pressable>
        </View>
        {editing ? (
          <View style={{ paddingBottom: spacing.sm }}>
            <Field
              label={t('appointment.questions.answerLabel')}
              placeholder={t('appointment.questions.answerPlaceholder')}
              value={answer}
              onChangeText={setAnswer}
              // Saved when the box loses focus, so nothing is lost by tapping away.
              onBlur={() => {
                void setQuestionAnswer(db, q.id, answer);
                onEdit(false);
              }}
              multiline
              autoFocus
            />
          </View>
        ) : null}
      </View>
    </SwipeToDismiss>
  );
}

/**
 * Questions to ask the doctor as a checklist, one tight line each. Tick one when asked, tap it to
 * write the answer, swipe it away to delete (with undo).
 */
export function QuestionsCard({
  appointmentId,
  questions,
}: {
  appointmentId: string;
  questions: readonly QuestionRow[];
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const { removed, remove, undo } = useDeferredDelete(deleteById);

  const live = questions.filter((q) => q.id !== removed?.id);

  const add = async () => {
    if (text.trim() === '') return;
    await addQuestions(db, appointmentId, [text]);
    setText('');
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
        <Text variant="heading">{t('appointment.questions.title')}</Text>
        {live.length > 0 ? (
          <Text secondary style={{ fontWeight: '700' }}>
            {localizeDigits(live.length)}
          </Text>
        ) : null}
      </View>
      <Text secondary>
        {live.length === 0 ? t('appointment.questions.empty') : t('appointment.questions.hint')}
      </Text>

      <View>
        {live.map((q, index) => (
          <QuestionItem
            key={q.id}
            question={q}
            first={index === 0}
            editing={editingId === q.id}
            onEdit={(on) => setEditingId(on ? q.id : null)}
            onRemove={() => remove(q.id, q.text)}
          />
        ))}
      </View>

      {removed ? <UndoRow label={removed.label} onUndo={undo} /> : null}

      <Field
        label={t('appointment.questions.placeholder')}
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => void add()}
        returnKeyType="done"
        maxLength={500}
        autoCapitalize="sentences"
      />
      <View style={{ flexDirection: 'row' }}>
        <Button
          variant="secondary"
          label={t('appointment.questions.add')}
          onPress={() => void add()}
          disabled={text.trim() === ''}
        />
      </View>
    </Card>
  );
}
