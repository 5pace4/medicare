import { useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, Share, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { BigButton } from '@/components/BigButton';
import {
  BellIcon,
  CheckIcon,
  EditIcon,
  InfoIcon,
  PhoneIcon,
  PinIcon,
  ShareIcon,
  TrashIcon,
} from '@/components/icons';
import { QuestionsCard } from '@/components/QuestionsCard';
import { SymptomsCard } from '@/components/SymptomsCard';
import { radius, spacing, useTheme } from '@/components/theme';
import { Button, Card, Text } from '@/components/ui';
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

/** One fact about the visit: a small icon and its text. */
function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md - 4 }}>
      <View style={{ width: 22, paddingTop: 1, alignItems: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/** A soft rounded button with an icon, for the quick actions on the visit card. */
function QuickAction({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={{
        flex: 1,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 16,
        backgroundColor: theme.surfaceAlt,
      }}
    >
      {icon}
      <Text style={{ fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function AppointmentDetailScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const insets = useInsets();
  const theme = useTheme();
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

  const send = async (medicines: Awaited<ReturnType<typeof listActiveMedications>>) => {
    setSharing(true);
    try {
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

  // The medicines in this app belong to the person who owns the phone, so the visit may be for
  // someone else: ask before putting them in the summary.
  const share = async () => {
    const medicines = await listActiveMedications(db);
    if (medicines.length === 0) {
      await send([]);
      return;
    }
    Alert.alert(t('appointment.detail.shareMedsTitle'), t('appointment.detail.shareMedsBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('appointment.detail.shareWithout'), onPress: () => void send([]) },
      { text: t('appointment.detail.shareWith'), onPress: () => void send(medicines) },
    ]);
  };

  const showAfterVisit = state !== 'upcoming' || visit.date <= today;

  const pill = open ? countdownText(tools, c) : t(`appointment.states.${state}`);
  const soon = open && ['now', 'minutes', 'hours', 'tomorrow'].includes(c.unit);
  const [whenColor, whenSoft] = !open
    ? state === 'done'
      ? [theme.success, theme.successSoft]
      : state === 'missed'
        ? [theme.danger, theme.dangerSoft]
        : [theme.textSecondary, theme.surfaceAlt]
    : soon
      ? [theme.warning, theme.warningSoft]
      : [theme.primary, theme.primarySoft];
  const icon = (Icon: typeof PinIcon) => <Icon color={theme.textSecondary} size={20} />;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md }}
      >
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: radius.xl,
            borderWidth: 1,
            borderColor: theme.border,
            padding: spacing.md + 2,
            gap: spacing.md - 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md - 2 }}>
            <Avatar name={visit.doctorName} size={58} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                accessibilityRole="header"
                numberOfLines={2}
                style={{ fontSize: 22, fontWeight: '600', letterSpacing: -0.3, lineHeight: 28 }}
              >
                {visit.doctorName}
              </Text>
              {visit.specialty ? <Text secondary>{visit.specialty}</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appointment.detail.delete')}
              onPress={confirmDelete}
              hitSlop={4}
              android_ripple={{ color: theme.ripple, borderless: true }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.dangerSoft,
                alignSelf: 'flex-start',
              }}
            >
              <TrashIcon color={theme.danger} size={20} />
            </Pressable>
          </View>

          <View
            style={{
              backgroundColor: whenSoft,
              borderRadius: 20,
              padding: spacing.md - 2,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: spacing.md,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="caption" style={{ color: whenColor, fontWeight: '700', fontSize: 13 }}>
                {pill}
              </Text>
              <Text style={{ fontSize: 18, fontWeight: '600' }}>
                {formatLocalDate(visit.date, 'weekdayMonthDay')}
              </Text>
            </View>
            <Text style={{ fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
              {localizeDigits(visit.time)}
            </Text>
          </View>

          <View style={{ gap: spacing.md - 4 }}>
            {visit.location || visit.address ? (
              <Fact icon={icon(PinIcon)}>
                {visit.location ? (
                  <Text style={{ fontWeight: '600' }}>{visit.location}</Text>
                ) : null}
                {visit.address ? (
                  <Text secondary style={{ fontSize: 14 }}>
                    {visit.address}
                  </Text>
                ) : null}
              </Fact>
            ) : null}
            {visit.phone ? (
              <Fact icon={icon(PhoneIcon)}>
                <Text>{localizeDigits(visit.phone)}</Text>
              </Fact>
            ) : null}
            {visit.reason ? (
              <Fact icon={icon(InfoIcon)}>
                <Text>{visit.reason}</Text>
              </Fact>
            ) : null}
            {open ? (
              <Fact icon={icon(BellIcon)}>
                <Text secondary style={{ fontSize: 14 }}>
                  {visit.remindersJson.length > 0
                    ? t('appointment.detail.remindersAt', { list: lead })
                    : t('appointment.detail.noReminders')}
                </Text>
              </Fact>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {visit.phone ? (
              <QuickAction
                label={t('appointment.detail.call')}
                icon={<PhoneIcon color={theme.text} size={18} />}
                onPress={() => void Linking.openURL(`tel:${visit.phone}`).catch(() => undefined)}
              />
            ) : null}
            <QuickAction
              label={t('appointment.detail.share')}
              icon={<ShareIcon color={theme.text} size={18} />}
              onPress={() => {
                if (!sharing) void share();
              }}
            />
            <QuickAction
              label={t('appointment.detail.edit')}
              icon={<EditIcon color={theme.text} size={18} />}
              onPress={() => nav.navigate('editAppointment', { id: visit.id })}
            />
          </View>
        </View>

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
        {showAfterVisit ? (
          <VisitNotesCard appointmentId={visit.id} saved={visit.visitNotes} />
        ) : null}

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={t('appointment.detail.followUp')}
              onPress={() => nav.navigate('addAppointment', { followUpOf: visit.id })}
            />
          </View>
          {open ? (
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label={t('appointment.detail.cancelVisit')}
                onPress={() => setStatus('cancelled')}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* The main action stays within reach while the page scrolls. */}
      <View
        style={{
          padding: spacing.md,
          paddingBottom: spacing.md + insets.bottom,
          backgroundColor: theme.background,
        }}
      >
        {open ? (
          <BigButton
            label={t('appointment.detail.markDone')}
            icon={(color) => <CheckIcon color={color} size={20} />}
            onPress={() => setStatus('done')}
          />
        ) : (
          <BigButton
            soft
            label={t('appointment.detail.reopen')}
            onPress={() => setStatus('upcoming')}
          />
        )}
      </View>
    </View>
  );
}
