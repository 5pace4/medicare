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
import { useT } from '@/lib/i18n';

import { CheckIcon, TrashIcon } from './icons';
import { MIN_TOUCH, spacing, useTheme } from './theme';
import { Button, Card, Field, Text } from './ui';

function QuestionItem({ question: q, first }: { question: QuestionRow; first: boolean }) {
  const t = useT();
  const theme = useTheme();
  const [answer, setAnswer] = useState(q.answer ?? '');

  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderTopColor: theme.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: q.asked }}
          accessibilityLabel={`${q.text}. ${
            q.asked ? t('appointment.questions.markNotAsked') : t('appointment.questions.markAsked')
          }`}
          onPress={() => void setQuestionAsked(db, q.id, !q.asked)}
          android_ripple={{ color: theme.ripple, borderless: true }}
          style={{
            width: MIN_TOUCH + 8,
            minHeight: MIN_TOUCH + 8,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              borderWidth: 2,
              borderColor: q.asked ? theme.success : theme.textSecondary,
              backgroundColor: q.asked ? theme.success : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {q.asked ? <CheckIcon color={theme.onPrimary} size={16} /> : null}
          </View>
        </Pressable>
        <View style={{ flex: 1, paddingVertical: spacing.sm }}>
          <Text style={{ color: q.asked ? theme.textSecondary : theme.text }}>{q.text}</Text>
          {q.asked ? (
            <Text variant="caption" style={{ color: theme.success, fontWeight: '700' }}>
              {t('appointment.questions.asked')}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('appointment.questions.remove')}: ${q.text}`}
          onPress={() => void deleteQuestion(db, q.id)}
          android_ripple={{ color: theme.ripple, borderless: true }}
          style={{
            width: MIN_TOUCH + 8,
            alignSelf: 'stretch',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TrashIcon color={theme.danger} size={22} />
        </Pressable>
      </View>
      {q.asked ? (
        <View style={{ paddingBottom: spacing.sm }}>
          <Field
            label={t('appointment.questions.answerLabel')}
            placeholder={t('appointment.questions.answerPlaceholder')}
            value={answer}
            onChangeText={setAnswer}
            // Saved when the box loses focus, so nothing is lost by tapping away.
            onBlur={() => void setQuestionAnswer(db, q.id, answer)}
            multiline
          />
        </View>
      ) : null}
    </View>
  );
}

/** Questions to ask the doctor. Tick one when asked, and write down the answer. */
export function QuestionsCard({
  appointmentId,
  questions,
}: {
  appointmentId: string;
  questions: readonly QuestionRow[];
}) {
  const t = useT();
  const [text, setText] = useState('');

  const add = async () => {
    if (text.trim() === '') return;
    await addQuestions(db, appointmentId, [text]);
    setText('');
  };

  return (
    <Card>
      <Text variant="heading">{t('appointment.questions.title')}</Text>
      <Text secondary>
        {questions.length === 0
          ? t('appointment.questions.empty')
          : t('appointment.questions.hint')}
      </Text>
      {questions.map((q, i) => (
        <QuestionItem key={q.id} question={q} first={i === 0} />
      ))}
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
