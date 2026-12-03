import { Pressable, View } from 'react-native';

import { experienceYears, isOpenToday, type Doctor } from '@/domain/doctors';
import { designationName } from '@/features/doctors/designations';
import { chamberDays, chamberTime, doctorInitials } from '@/features/doctors/format';
import { specialtyName } from '@/features/doctors/specialties';
import { localizeDigits } from '@/lib/format';
import i18n, { useT } from '@/lib/i18n';
import { todayLocal } from '@/lib/time';

import { ClockIcon, PinIcon } from './icons';
import { radius, spacing, useRaised, useTheme } from './theme';
import { Badge, Text } from './ui';

/**
 * One doctor in a list, with the same lines in the same order on every card so a long list can
 * be scanned: name, rank and specialty, degrees, a small row of facts (experience, open today),
 * then where and when.
 */
export function DoctorCard({
  doctor,
  weekday,
  onPress,
  showSpecialty = true,
}: {
  doctor: Doctor;
  weekday: number;
  onPress: () => void;
  /** Leave the specialty out where the page already says it (a specialty's own list). */
  showSpecialty?: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  const raised = useRaised();
  const bn = i18n.language === 'bn';
  const name = bn && doctor.nameBn ? doctor.nameBn : doctor.nameEn;
  const place = doctor.places[0];
  const open = doctor.places.some((p) => isOpenToday(p, weekday));
  const speciality = specialtyName(doctor.specialtyId, i18n.language);
  const rank = designationName(doctor.designationId, i18n.language);
  const years = experienceYears(doctor.practisingSince, Number(todayLocal().slice(0, 4)));
  const experience =
    years === null ? '' : t('doctors.experienceShort', { n: localizeDigits(years) });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        rank ? `${rank} ${name}` : name,
        speciality,
        doctor.qualifications,
        experience,
        place?.hospital,
        open ? t('doctors.openToday') : '',
      ]
        .filter(Boolean)
        .join(', ')}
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

      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="heading" numberOfLines={1}>
          {name}
        </Text>
        <Text numberOfLines={1} style={{ color: theme.primary, fontWeight: '600' }}>
          {[rank, showSpecialty ? speciality : ''].filter(Boolean).join(' · ')}
        </Text>
        {doctor.qualifications ? (
          <Text secondary numberOfLines={1} style={{ fontSize: 14 }}>
            {doctor.qualifications}
          </Text>
        ) : null}

        {experience || open ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.xs,
              marginTop: spacing.xs,
            }}
          >
            {experience ? <Badge label={experience} tone="primary" /> : null}
            {open ? <Badge label={t('doctors.openToday')} tone="success" /> : null}
          </View>
        ) : null}

        {place ? (
          <View style={{ gap: 3, marginTop: spacing.xs }}>
            <Fact icon={<PinIcon color={theme.textSecondary} size={16} />}>
              {`${place.hospital} · ${place.area.split(' · ').pop()}`}
            </Fact>
            <Fact icon={<ClockIcon color={theme.textSecondary} size={16} />}>
              {`${chamberDays(place)} · ${chamberTime(place)}`}
            </Fact>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** One line of a card: a small icon, then one line of text. */
function Fact({ icon, children }: { icon: React.ReactNode; children: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}>
      {icon}
      <Text secondary numberOfLines={2} style={{ flex: 1, fontSize: 14 }}>
        {children}
      </Text>
    </View>
  );
}
