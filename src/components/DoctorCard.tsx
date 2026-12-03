import { Pressable, View } from 'react-native';

import { isOpenToday, type Doctor } from '@/domain/doctors';
import { chamberDays, chamberTime, doctorInitials } from '@/features/doctors/format';
import { specialtyName } from '@/features/doctors/specialties';
import i18n, { useT } from '@/lib/i18n';

import { radius, spacing, useRaised, useTheme } from './theme';
import { Badge, Text } from './ui';

/** One doctor in a list: who, where, which chamber days, and whether the chamber is open today. */
export function DoctorCard({
  doctor,
  weekday,
  onPress,
}: {
  doctor: Doctor;
  weekday: number;
  onPress: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const raised = useRaised();
  const bn = i18n.language === 'bn';
  const name = bn && doctor.nameBn ? doctor.nameBn : doctor.nameEn;
  const place = doctor.places[0];
  const open = doctor.places.some((p) => isOpenToday(p, weekday));
  const speciality = specialtyName(doctor.specialtyId, i18n.language);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${speciality}${place ? `, ${place.hospital}` : ''}`}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          flexDirection: 'row',
          gap: spacing.md,
          padding: spacing.md,
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
        },
        raised,
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: theme.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: theme.primary, fontWeight: '800' }}>{doctorInitials(name)}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading" numberOfLines={1}>
          {name}
        </Text>
        <Text secondary numberOfLines={1}>
          {speciality}
        </Text>
        {place ? (
          <>
            <Text secondary variant="caption" numberOfLines={1} style={{ fontSize: 14 }}>
              {place.hospital} · {place.area}
            </Text>
            <Text secondary variant="caption" numberOfLines={1} style={{ fontSize: 14 }}>
              {chamberDays(place)} · {chamberTime(place)}
            </Text>
          </>
        ) : null}
        {open ? (
          <View style={{ flexDirection: 'row', marginTop: spacing.xs }}>
            <Badge label={t('doctors.openToday')} tone="success" />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
