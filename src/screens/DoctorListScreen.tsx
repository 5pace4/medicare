import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { ComboField } from '@/components/ComboField';
import { DoctorCard } from '@/components/DoctorCard';
import { Header } from '@/components/Header';
import { SearchIcon } from '@/components/icons';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/components/theme';
import { Button, Card, Chip, Text } from '@/components/ui';
import { EMPTY_FILTER, facetsFor, filterDoctors, type DoctorFilter } from '@/domain/doctors';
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

/**
 * The page a specialty opens: its doctors, with the hospital, area and "open today" filters and a
 * search box to narrow them. Also used for a search or a hospital or area picked on the first
 * page, which start with that filter already set.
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

  // Hospital and area options follow the specialty, so an option never leads to zero doctors.
  const facets = useMemo(
    () =>
      facetsFor(
        filter.specialtyId ? doctors.filter((d) => d.specialtyId === filter.specialtyId) : doctors,
      ),
    [doctors, filter.specialtyId],
  );
  const results = useMemo(
    () => filterDoctors(doctors, filter, weekday, label),
    // The labels follow the language; `t` changes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doctors, filter, weekday, t],
  );

  const title = filter.specialtyId ? label(filter.specialtyId) : t('doctors.results');
  const countText = t(results.length === 1 ? 'doctors.countOne' : 'doctors.countMany', {
    n: localizeDigits(results.length),
  });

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
          {filter.query !== '' ? (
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

        <ComboField
          label={t('doctors.hospital')}
          placeholder={t('doctors.hospitalPlaceholder')}
          options={facets.hospitals}
          value={filter.hospital}
          onChange={(hospital) => set({ hospital })}
        />
        <ComboField
          label={t('doctors.area')}
          placeholder={t('doctors.areaPlaceholder')}
          options={facets.areas}
          value={filter.area}
          onChange={(area) => set({ area })}
        />
        <View style={{ flexDirection: 'row' }}>
          <Chip
            label={filter.openToday ? `✓ ${t('doctors.openToday')}` : t('doctors.openToday')}
            selected={filter.openToday}
            onPress={() => set({ openToday: !filter.openToday })}
          />
        </View>

        {results.length === 0 ? (
          <Card>
            <Text secondary>{t('doctors.none')}</Text>
            <Button
              variant="secondary"
              size="sm"
              label={t('doctors.clearFilters')}
              onPress={() => set({ hospital: null, area: null, openToday: false, query: '' })}
            />
          </Card>
        ) : (
          results.map((d) => (
            <DoctorCard
              key={d.id}
              doctor={d}
              weekday={weekday}
              onPress={() => nav.navigate('doctor', { id: d.id })}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}
