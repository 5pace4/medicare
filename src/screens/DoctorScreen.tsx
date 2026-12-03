import { Linking, ScrollView, View } from 'react-native';

import { PhoneIcon, PinIcon } from '@/components/icons';
import { radius, spacing, useTheme } from '@/components/theme';
import { Badge, Button, Card, Text } from '@/components/ui';
import { experienceYears, isOpenToday } from '@/domain/doctors';
import { designationName } from '@/features/doctors/designations';
import { SHOWING_SAMPLE_DATA, getDoctor, specialtyName } from '@/features/doctors';
import { chamberDays, chamberTime, doctorInitials, weekdayOf } from '@/features/doctors/format';
import { localizeDigits } from '@/lib/format';
import i18n, { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { todayLocal, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

/** One doctor: who they are and, for each place they sit, how to reach and book them. */
export function DoctorScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const insets = useInsets();
  const weekday = weekdayOf(useTodayLocal());
  const doctor = getDoctor(params.id);

  if (!doctor) {
    return (
      <Text secondary style={{ padding: spacing.md }}>
        {t('doctors.notFound')}
      </Text>
    );
  }
  const rank = designationName(doctor.designationId, i18n.language);
  const years = experienceYears(doctor.practisingSince, Number(todayLocal().slice(0, 4)));
  const name = i18n.language === 'bn' && doctor.nameBn ? doctor.nameBn : doctor.nameEn;

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      {SHOWING_SAMPLE_DATA ? (
        <Card style={{ backgroundColor: theme.warningSoft, borderColor: theme.warning }}>
          <Text style={{ color: theme.warning, fontWeight: '700' }}>
            {t('doctors.sampleBanner')}
          </Text>
        </Card>
      ) : null}

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: theme.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 22 }}>
              {doctorInitials(name)}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text accessibilityRole="header" variant="title">
              {name}
            </Text>
            <View style={{ flexDirection: 'row' }}>
              <Badge label={specialtyName(doctor.specialtyId, i18n.language)} tone="primary" />
            </View>
          </View>
        </View>
        {rank ? <Text style={{ color: theme.primary, fontWeight: '700' }}>{rank}</Text> : null}
        {doctor.qualifications ? <Text secondary>{doctor.qualifications}</Text> : null}
        {years !== null ? (
          <Text secondary>
            {t(years === 1 ? 'doctors.experienceOne' : 'doctors.experienceMany', {
              n: localizeDigits(years),
            })}
          </Text>
        ) : null}
      </Card>

      {doctor.places.map((place) => {
        const open = isOpenToday(place, weekday);
        const phone = place.phone;
        const url = place.bookingUrl;
        return (
          <Card key={`${place.hospital}:${place.address}`}>
            <View style={{ gap: 2 }}>
              <Text variant="heading">{place.hospital}</Text>
              {place.branch ? <Text secondary>{place.branch}</Text> : null}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
              <PinIcon color={theme.textSecondary} size={18} />
              <Text secondary style={{ flex: 1 }}>
                {place.address}, {place.area}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: open ? theme.successSoft : theme.surfaceAlt,
                borderRadius: radius.md,
                padding: spacing.md,
                gap: 2,
              }}
            >
              <Text
                style={{ color: open ? theme.success : theme.textSecondary, fontWeight: '700' }}
              >
                {open ? t('doctors.openToday') : t('doctors.chamber')}
              </Text>
              <Text style={{ fontWeight: '700' }}>{chamberTime(place)}</Text>
              <Text secondary>{chamberDays(place)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {phone ? (
                <View style={{ flex: 1 }}>
                  <Button
                    variant="secondary"
                    label={t('doctors.call')}
                    onPress={() => void Linking.openURL(`tel:${phone}`).catch(() => undefined)}
                  />
                </View>
              ) : null}
              {url ? (
                <View style={{ flex: 1 }}>
                  <Button
                    variant="secondary"
                    label={t('doctors.booking')}
                    onPress={() => void Linking.openURL(url).catch(() => undefined)}
                  />
                </View>
              ) : null}
            </View>
            {phone ? (
              <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
                <PhoneIcon color={theme.textSecondary} size={16} />
                <Text secondary variant="caption">
                  {phone}
                </Text>
              </View>
            ) : null}
            <Button
              label={t('doctors.book')}
              onPress={() =>
                nav.navigate('addAppointment', {
                  followUpOf: null,
                  doctor: { id: doctor.id, place: doctor.places.indexOf(place) },
                })
              }
            />
          </Card>
        );
      })}
    </ScrollView>
  );
}
