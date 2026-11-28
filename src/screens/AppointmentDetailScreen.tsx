import { useState } from 'react';
import { Alert, Linking, ScrollView, Share, View } from 'react-native';

import { QuestionsCard } from '@/components/QuestionsCard';
import { SymptomsCard } from '@/components/SymptomsCard';
import { spacing } from '@/components/theme';
import { Button, Card, Text } from '@/components/ui';
import { HeroAction, VisitHero } from '@/components/VisitHero';
import { VisitNotesCard } from '@/components/VisitNotesCard';
import { db } from '@/db/client';
import {
  appointmentInstant,
  appointmentState,
  countdown,
  type AppointmentStatus,
} from '@/domain/appointments';
import {
  buildVisitSummary,
  countdownText,
  deleteAppointment,
  setAppointmentStatus,
  useAppointmentDetail,
  useTextTools,
} from '@/features/appointments';
import { listActiveMedications } from '@/features/medications';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

export function AppointmentDetailScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const insets = useInsets();
  const tools = useTextTools();
  const timeZone = getDeviceTimeZone();
  const today = useTodayLocal();
  const now = useNow();
  const visit = useAppointmentDetail(params.id);
  const [sharing, setSharing] = useState(false);

  if (!visit) {
    return (
      <Text secondary style={{ padding: spacing.md }}>
        {visit === null ? t('appointment.notFound') : t('common.loading')}
      </Text>
    );
  }

  const state = appointmentState(visit, now, timeZone);
  const open = state === 'upcoming';
  const c = countdown(appointmentInstant(visit, timeZone), now, timeZone);
  // Days of a symptom are counted to the visit once it has happened, so they stop changing.
  const asOf = visit.date < today ? visit.date : today;
  const lead = visit.remindersJson.map((m) => t(`appointment.form.leads.${m}`)).join(', ');

  const setStatus = (status: AppointmentStatus) => void setAppointmentStatus(db, visit.id, status);

  const confirmDelete = () =>
    Alert.alert(t('appointment.detail.deleteTitle'), t('appointment.detail.deleteBody'), [
      { text: t('medicines.cancel'), style: 'cancel' },
      {
        text: t('appointment.detail.delete'),
        style: 'destructive',
        onPress: () => {
          void deleteAppointment(db, visit.id).then(() => nav.goBack());
        },
      },
    ]);

  const share = async () => {
    setSharing(true);
    try {
      const medicines = await listActiveMedications(db);
      const message = buildVisitSummary({
        appointment: visit,
        medicines,
        asOf,
        today,
        tools: { ...tools, date: (d) => formatLocalDate(d, 'full') },
      });
      await Share.share({ message });
    } finally {
      setSharing(false);
    }
  };

  const showAfterVisit = state !== 'upcoming' || visit.date <= today;

  const pill = open ? countdownText(tools, c) : t(`appointment.states.${state}`);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <VisitHero
        state={state}
        pill={pill}
        doctor={visit.doctorName}
        specialty={visit.specialty}
        date={visit.date}
        time={visit.time}
        reason={visit.reason}
        location={visit.location}
        actions={
          <>
            {visit.phone ? (
              <HeroAction
                label={t('appointment.detail.call')}
                hint={localizeDigits(visit.phone)}
                onPress={() => void Linking.openURL(`tel:${visit.phone}`).catch(() => undefined)}
              />
            ) : null}
            <HeroAction
              label={t('appointment.detail.share')}
              hint={t('appointment.detail.shareHint')}
              onPress={() => {
                if (!sharing) void share();
              }}
            />
            <HeroAction
              label={t('appointment.detail.edit')}
              onPress={() => nav.navigate('editAppointment', { id: visit.id })}
            />
          </>
        }
      />

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {open ? (
          <>
            <View style={{ flex: 1 }}>
              <Button label={t('appointment.detail.markDone')} onPress={() => setStatus('done')} />
            </View>
            <Button
              variant="secondary"
              label={t('appointment.detail.cancelVisit')}
              onPress={() => setStatus('cancelled')}
            />
          </>
        ) : (
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={t('appointment.detail.reopen')}
              onPress={() => setStatus('upcoming')}
            />
          </View>
        )}
      </View>
      {open ? (
        <Text secondary variant="caption" style={{ paddingHorizontal: spacing.xs }}>
          {visit.remindersJson.length > 0
            ? t('appointment.detail.remindersAt', { list: lead })
            : t('appointment.detail.noReminders')}
        </Text>
      ) : null}

      {visit.notes ? (
        <Card>
          <Text secondary variant="caption" style={{ fontWeight: '600' }}>
            {t('appointment.detail.notesTitle')}
          </Text>
          <Text>{visit.notes}</Text>
        </Card>
      ) : null}

      <SymptomsCard
        appointmentId={visit.id}
        symptoms={visit.symptoms}
        today={today}
        asOf={asOf}
        startOpen={visit.symptoms.length === 0}
      />
      <QuestionsCard appointmentId={visit.id} questions={visit.questions} />
      {showAfterVisit ? <VisitNotesCard appointmentId={visit.id} saved={visit.visitNotes} /> : null}

      <Button
        variant="secondary"
        label={t('appointment.detail.followUp')}
        onPress={() => nav.navigate('addAppointment', { followUpOf: visit.id })}
      />
      <Button variant="ghost" label={t('appointment.detail.delete')} onPress={confirmDelete} />
    </ScrollView>
  );
}
