import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { DoctorCard } from '@/components/DoctorCard';
import { Header } from '@/components/Header';
import { SearchIcon } from '@/components/icons';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/components/theme';
import { Button, Card, Chip, Text } from '@/components/ui';
import {
  EMPTY_FILTER,
  facetsFor,
  filterDoctors,
  suggest,
  type DoctorFilter,
  type Suggestion,
} from '@/domain/doctors';
import { specialtyName, useDoctors } from '@/features/doctors';
import { weekdayOf } from '@/features/doctors/format';
import { localizeDigits } from '@/lib/format';
import i18n, { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

export interface DoctorListParams {
  specialtyId?: string;
  hospital?: string;
  area?: string;
  query?: string;
}

/** Suggestions offered when the box is empty and focused: the biggest hospitals and areas. */
const TOP_SUGGESTIONS = 4;

/**
 * The page a specialty opens: its doctors and one search box. Typing narrows the list at once and
 * offers hospitals and areas; choosing one becomes a removable chip under the box. A search, a
 * hospital or an area picked on the first page opens this page with that already set.
 */
export function DoctorListScreen({ params }: { params: DoctorListParams }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const insets = useInsets();
  const weekday = weekdayOf(useTodayLocal());
  const doctors = useDoctors();

  const [filter, setFilter] = useState<DoctorFilter>({
    ...EMPTY_FILTER,
    specialtyId: params.specialtyId ?? null,
    hospital: params.hospital ?? null,
    area: params.area ?? null,
    query: params.query ?? '',
  });
  const [focused, setFocused] = useState(false);
  const set = (patch: Partial<DoctorFilter>) => setFilter((f) => ({ ...f, ...patch }));

  const label = (id: string) => specialtyName(id, i18n.language);

  // Hospitals and areas of this specialty only, so a suggestion never leads to zero doctors.
  const facets = useMemo(
    () =>
      facetsFor(
        filter.specialtyId ? doctors.filter((d) => d.specialtyId === filter.specialtyId) : doctors,
      ),
    [doctors, filter.specialtyId],
  );
  const pool = useMemo(
    () => [
      ...facets.hospitals.map((h): Suggestion => ({ kind: 'hospital', id: h.name, label: h.name })),
      ...facets.areas.map((a): Suggestion => ({ kind: 'area', id: a.name, label: a.name })),
    ],
    [facets],
  );
  const results = useMemo(
    () => filterDoctors(doctors, filter, weekday, label),
    // The labels follow the language; `t` changes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doctors, filter, weekday, t],
  );

  const typed = filter.query.trim() !== '';
  const suggestions = !focused
    ? []
    : typed
      ? suggest(pool, filter.query).filter((s) => s.id !== filter.hospital && s.id !== filter.area)
      : [
          ...pool.filter((s) => s.kind === 'hospital').slice(0, TOP_SUGGESTIONS),
          ...pool.filter((s) => s.kind === 'area').slice(0, TOP_SUGGESTIONS),
        ].filter((s) => s.id !== filter.hospital && s.id !== filter.area);

  const choose = (s: Suggestion) => {
    set({
      query: '',
      ...(s.kind === 'hospital' ? { hospital: s.id } : {}),
      ...(s.kind === 'area' ? { area: s.id } : {}),
    });
  };

  const KIND_KEYS = { hospital: 'doctors.kindHospital', area: 'doctors.kindArea' } as const;

  const title = filter.specialtyId ? label(filter.specialtyId) : t('doctors.results');
  const countText = t(results.length === 1 ? 'doctors.countOne' : 'doctors.countMany', {
    n: localizeDigits(results.length),
  });
  const filtering = filter.hospital !== null || filter.area !== null || filter.openToday || typed;

  return (
    <View style={{ flex: 1 }}>
      <Header title={title} subtitle={countText} onBack={nav.goBack} backLabel={t('common.back')} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.md,
          paddingBottom: spacing.xl + insets.bottom,
          gap: spacing.md,
        }}
      >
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
              accessibilityLabel={t('doctors.searchInList')}
              placeholder={t('doctors.searchInList')}
              placeholderTextColor={theme.textSecondary}
              value={filter.query}
              onChangeText={(query) => set({ query })}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              returnKeyType="search"
              style={{ flex: 1, minHeight: 48, color: theme.text, fontSize: 16 }}
            />
            {typed ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('doctors.clearSearch')}
                onPress={() => set({ query: '' })}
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
                  accessibilityLabel={`${t(KIND_KEYS[s.kind as 'hospital' | 'area'])}: ${s.label}`}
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
                    {t(KIND_KEYS[s.kind as 'hospital' | 'area'])}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {filter.hospital ? (
            <Chip
              label={`${filter.hospital}  ✕`}
              selected
              onPress={() => set({ hospital: null })}
            />
          ) : null}
          {filter.area ? (
            <Chip label={`${filter.area}  ✕`} selected onPress={() => set({ area: null })} />
          ) : null}
          <Chip
            label={filter.openToday ? `✓ ${t('doctors.openToday')}` : t('doctors.openToday')}
            selected={filter.openToday}
            onPress={() => set({ openToday: !filter.openToday })}
          />
        </View>

        {results.length === 0 ? (
          <Card>
            <Text secondary>{t('doctors.none')}</Text>
            {filtering ? (
              <Button
                variant="secondary"
                size="sm"
                label={t('doctors.clearFilters')}
                onPress={() => set({ hospital: null, area: null, openToday: false, query: '' })}
              />
            ) : null}
          </Card>
        ) : (
          results.map((d) => (
            <DoctorCard
              key={d.id}
              doctor={d}
              weekday={weekday}
              showSpecialty={filter.specialtyId === null}
              onPress={() => nav.navigate('doctor', { id: d.id })}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
