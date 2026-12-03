import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { SearchIcon } from '@/components/icons';
import { SpecialtyCard } from '@/components/SpecialtyCard';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/components/theme';
import { Card, SectionTitle, Text } from '@/components/ui';
import { specialtyCounts, suggest, type Suggestion } from '@/domain/doctors';
import {
  SHOWING_SAMPLE_DATA,
  specialtyName,
  useDoctors,
  useSuggestionPool,
} from '@/features/doctors';
import i18n, { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useNavigation } from '@/navigation/navigation';

import type { DoctorListParams } from './DoctorListScreen';

/**
 * The first page of the Doctors side of the Visits tab: only the search box and the specialty
 * cards. Opening a specialty (or searching, or picking a hospital or area from the suggestions)
 * opens a new page with the matching doctors and the filters. Read-only: the person does not add
 * doctors.
 */
export function DoctorsPane() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const insets = useInsets();
  const doctors = useDoctors();
  const pool = useSuggestionPool(doctors);

  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);

  const openList = (params: DoctorListParams) => {
    setText('');
    setFocused(false);
    nav.navigate('doctorList', params);
  };

  const counts = useMemo(() => specialtyCounts(doctors), [doctors]);
  const cards = useMemo(
    () =>
      [...counts.entries()]
        .map(([id, count]) => ({ id, count, name: specialtyName(id, i18n.language) }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    // The language is read from i18n, so re-sort when `t` (which changes with it) changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [counts, t],
  );

  const suggestions = focused ? suggest(pool, text) : [];

  const choose = (s: Suggestion) => {
    if (s.kind === 'doctor') {
      setFocused(false);
      nav.navigate('doctor', { id: s.id });
      return;
    }
    openList({
      ...(s.kind === 'specialty' ? { specialtyId: s.id } : {}),
      ...(s.kind === 'hospital' ? { hospital: s.id } : {}),
      ...(s.kind === 'area' ? { area: s.id } : {}),
    });
  };

  const KIND_KEYS = {
    doctor: 'doctors.kindDoctor',
    specialty: 'doctors.kindSpecialty',
    hospital: 'doctors.kindHospital',
    area: 'doctors.kindArea',
  } as const;

  // Specialty cards two to a row.
  const rows: (typeof cards)[] = [];
  for (let i = 0; i < cards.length; i += 2) rows.push(cards.slice(i, i + 2));

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: 96 + insets.bottom,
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

      <View style={{ gap: spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            minHeight: 52,
            paddingHorizontal: spacing.md,
            backgroundColor: theme.surface,
            borderWidth: 1.5,
            borderColor: focused ? theme.primary : theme.border,
            borderRadius: radius.md,
          }}
        >
          <SearchIcon color={theme.textSecondary} size={20} />
          <TextInput
            accessibilityLabel={t('doctors.searchPlaceholder')}
            placeholder={t('doctors.searchPlaceholder')}
            placeholderTextColor={theme.textSecondary}
            value={text}
            onChangeText={setText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={() => {
              if (text.trim() !== '') openList({ query: text.trim() });
            }}
            returnKeyType="search"
            style={{ flex: 1, minHeight: 48, color: theme.text, fontSize: 16 }}
          />
          {text !== '' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('doctors.clearSearch')}
              onPress={() => setText('')}
              hitSlop={8}
              style={{
                minWidth: 32,
                minHeight: MIN_TOUCH,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text secondary style={{ fontSize: 18 }}>
                ✕
              </Text>
            </Pressable>
          ) : null}
        </View>

        {suggestions.length > 0 ? (
          <View
            accessibilityRole="list"
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              overflow: 'hidden',
            }}
          >
            {suggestions.map((s, i) => (
              <Pressable
                key={`${s.kind}:${s.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${t(KIND_KEYS[s.kind])}: ${s.label}`}
                onPress={() => choose(s)}
                android_ripple={{ color: theme.ripple }}
                style={{
                  minHeight: MIN_TOUCH,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                  paddingHorizontal: spacing.md,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: theme.border,
                }}
              >
                <Text numberOfLines={1} style={{ flex: 1 }}>
                  {s.label}
                </Text>
                <Text secondary variant="caption">
                  {t(KIND_KEYS[s.kind])}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <SectionTitle>{t('doctors.specialties')}</SectionTitle>
      <View style={{ gap: spacing.sm }}>
        {rows.map((row) => (
          <View key={row[0]?.id} style={{ flexDirection: 'row', gap: spacing.sm }}>
            {row.map((c) => (
              <SpecialtyCard
                key={c.id}
                name={c.name}
                count={c.count}
                selected={false}
                onPress={() => openList({ specialtyId: c.id })}
              />
            ))}
            {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
