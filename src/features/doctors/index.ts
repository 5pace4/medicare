import { useMemo } from 'react';

import type { Doctor, Suggestion } from '@/domain/doctors';
import i18n from '@/lib/i18n';

import { SAMPLE_DOCTORS } from './sample-data';
import { SPECIALTIES, specialtyName } from './specialties';

export { SPECIALTIES, specialtyName };

/** True while the page shows made-up data (see sample-data.ts). Removed with the real database. */
export const SHOWING_SAMPLE_DATA = true;

/** All doctors. A constant list for now; the bundled database will be read here instead. */
export function useDoctors(): readonly Doctor[] {
  return SAMPLE_DOCTORS;
}

export function getDoctor(id: string): Doctor | undefined {
  return SAMPLE_DOCTORS.find((d) => d.id === id);
}

/** What the search box can suggest: specialties, hospitals, areas and doctors. */
export function useSuggestionPool(doctors: readonly Doctor[]): Suggestion[] {
  const language = i18n.language;
  return useMemo(() => {
    const hospitals = new Set<string>();
    const areas = new Set<string>();
    for (const d of doctors)
      for (const p of d.places) {
        hospitals.add(p.hospital);
        areas.add(p.area);
      }
    return [
      ...SPECIALTIES.map((s): Suggestion => ({
        kind: 'specialty',
        id: s.id,
        label: specialtyName(s.id, language),
      })),
      ...[...hospitals].map((h): Suggestion => ({ kind: 'hospital', id: h, label: h })),
      ...[...areas].map((a): Suggestion => ({ kind: 'area', id: a, label: a })),
      ...doctors.map((d): Suggestion => ({
        kind: 'doctor',
        id: d.id,
        label: language === 'bn' && d.nameBn ? d.nameBn : d.nameEn,
      })),
    ];
  }, [doctors, language]);
}
