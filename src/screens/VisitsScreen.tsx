import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { Alert, SectionList, View } from 'react-native';

import { AppointmentCard } from '@/components/AppointmentCard';
import { SwipeToDismiss } from '@/components/SwipeToDismiss';
import { UndoRow } from '@/components/UndoRow';
import { useDeferredDelete } from '@/components/use-deferred-delete';
import { PlusIcon, VisitIcon } from '@/components/icons';
import { SymptomsCard } from '@/components/SymptomsCard';
import { radius, spacing, useTheme } from '@/components/theme';
import { Button, Fab, Text } from '@/components/ui';
import { db } from '@/db/client';
import { appointmentQuestions, appointmentSymptoms, appointments } from '@/db/schema';
import { partitionAppointments } from '@/domain/appointments';
import { deleteAppointment, useLooseSymptoms } from '@/features/appointments';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

/** How many items each visit has, from two tiny live queries (no per-card queries). */
function useCounts() {
  const symptoms = useLiveQuery(
    db.select({ appointmentId: appointmentSymptoms.appointmentId }).from(appointmentSymptoms),
  );
  const questions = useLiveQuery(
    db.select({ appointmentId: appointmentQuestions.appointmentId }).from(appointmentQuestions),
  );
  return useMemo(() => {
    const map = new Map<string, { symptoms: number; questions: number }>();
    const entry = (id: string) => {
      const found = map.get(id) ?? { symptoms: 0, questions: 0 };
      map.set(id, found);
      return found;
    };
    for (const s of symptoms.data)
      if (s.appointmentId !== null) entry(s.appointmentId).symptoms += 1;
    for (const q of questions.data) entry(q.appointmentId).questions += 1;
    return map;
  }, [symptoms.data, questions.data]);
}

const deleteById = (id: string) => deleteAppointment(db, id);

export function VisitsScreen() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const timeZone = getDeviceTimeZone();
  const now = useNow();
  const { data } = useLiveQuery(db.select().from(appointments));
  const counts = useCounts();
  const today = useTodayLocal();
  const noted = useLooseSymptoms();

  // Swiping a visit away hides it at once and deletes it after a few seconds unless undone.
  const { removed, remove, undo } = useDeferredDelete(deleteById);

  // The trash icon on a card asks first, like the swipe does.
  const confirmRemove = (id: string, name: string) =>
    Alert.alert(t('appointment.detail.deleteTitle'), t('appointment.detail.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => remove(id, name) },
    ]);

  const sections = useMemo(() => {
    const { upcoming, past } = partitionAppointments(
      data.filter((a) => a.id !== removed?.id),
      now,
      timeZone,
    );
    return [
      ...(upcoming.length > 0 ? [{ key: 'upcoming', data: upcoming }] : []),
      ...(past.length > 0 ? [{ key: 'past', data: past }] : []),
    ];
  }, [data, removed, now, timeZone]);

  const add = () => nav.navigate('addAppointment', { followUpOf: null });

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={sections}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={
          <View style={{ gap: spacing.md }}>
            {removed ? (
              <View style={{ paddingHorizontal: spacing.md }}>
                <UndoRow label={removed.label} onUndo={undo} />
              </View>
            ) : null}
            <View style={{ paddingHorizontal: spacing.md }}>
              <SymptomsCard
                appointmentId={null}
                symptoms={noted}
                today={today}
                asOf={today}
                title={t('appointment.symptoms.notesTitle')}
                hint={t('appointment.symptoms.notesHint')}
              />
            </View>
          </View>
        }
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: 96, flexGrow: 1 }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        renderSectionHeader={({ section }) => (
          <View
            style={{
              paddingHorizontal: spacing.md,
              paddingTop: spacing.lg,
              paddingBottom: spacing.sm,
            }}
          >
            <Text
              accessibilityRole="header"
              variant="caption"
              style={{
                color: theme.textSecondary,
                fontSize: 14,
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: 0.8,
              }}
            >
              {t(`appointment.${section.key}`)} · {localizeDigits(section.data.length)}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: spacing.md }}>
            <SwipeToDismiss
              actionLabel={t('appointment.detail.delete')}
              backdrop={theme.dangerSoft}
              backdropRadius={radius.lg}
              confirm={{
                title: t('appointment.detail.deleteTitle'),
                message: t('appointment.detail.deleteBody'),
              }}
              onDismiss={() => remove(item.id, item.doctorName)}
            >
              <AppointmentCard
                appointment={item}
                counts={counts.get(item.id) ?? { symptoms: 0, questions: 0 }}
                now={now}
                timeZone={timeZone}
                onPress={() => nav.navigate('appointment', { id: item.id })}
                onDelete={() => confirmRemove(item.id, item.doctorName)}
              />
            </SwipeToDismiss>
          </View>
        )}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.md,
              padding: spacing.lg,
            }}
          >
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: theme.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <VisitIcon color={theme.primary} size={40} />
            </View>
            <Button label={t('appointment.add')} onPress={add} />
          </View>
        }
      />
      {data.length > 0 ? (
        <Fab label={t('appointment.add')} bottom={spacing.md} onPress={add}>
          <PlusIcon color={theme.onPrimary} size={24} />
        </Fab>
      ) : null}
    </View>
  );
}
