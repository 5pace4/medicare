import { useState } from 'react';
import { View } from 'react-native';

import { db } from '@/db/client';
import { setVisitNotes } from '@/features/appointments';
import { useT } from '@/lib/i18n';

import { spacing, useTheme } from './theme';
import { Button, Card, Field, Text } from './ui';

/** What the doctor said, written down after the visit while it is still fresh. */
export function VisitNotesCard({
  appointmentId,
  saved,
}: {
  appointmentId: string;
  /** What is stored now. */
  saved: string | null;
}) {
  const t = useT();
  const theme = useTheme();
  const [text, setText] = useState(saved ?? '');
  const [justSaved, setJustSaved] = useState(false);
  const dirty = text.trim() !== (saved ?? '');

  return (
    <Card>
      <Text variant="heading">{t('appointment.visitNotes.title')}</Text>
      <Text secondary>{t('appointment.visitNotes.hint')}</Text>
      <Field
        label={t('appointment.visitNotes.title')}
        placeholder={t('appointment.visitNotes.placeholder')}
        value={text}
        onChangeText={(v) => {
          setText(v);
          setJustSaved(false);
        }}
        multiline
        maxLength={10_000}
        autoCapitalize="sentences"
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Button
          variant="secondary"
          label={t('appointment.visitNotes.save')}
          disabled={!dirty}
          onPress={() => {
            void setVisitNotes(db, appointmentId, text).then(() => setJustSaved(true));
          }}
        />
        {justSaved && !dirty ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: theme.success, fontWeight: '700' }}
          >
            {t('appointment.visitNotes.saved')}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
