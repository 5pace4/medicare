/**
 * Doctor directory logic: filtering, counts per specialty, facets and typing suggestions.
 * Pure (no React Native), so it runs under plain Jest. The doctors themselves come from a
 * read-only database that ships with the app; this file does not care where they are loaded from.
 */

/** Weekdays are 0 = Sunday ... 6 = Saturday, the same as `Date.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DoctorPlace {
  hospital: string;
  /** Branch or building, when the hospital has several. */
  branch?: string;
  address: string;
  /** "Dhaka · Gulshan": district, then area. Used as one filter value. */
  area: string;
  /** A hospital or chamber line, never a personal number. */
  phone: string | null;
  days: readonly number[];
  /** "HH:mm" local time. */
  opens: string;
  closes: string;
  bookingUrl: string | null;
}

export interface Doctor {
  id: string;
  nameEn: string;
  nameBn: string | null;
  specialtyId: string;
  /** Rank such as 'professor' or 'consultant'; null when not known. */
  designationId: string | null;
  qualifications: string;
  /** Year the doctor started practising; experience is worked out from it, so it never goes stale. */
  practisingSince: number | null;
  places: readonly DoctorPlace[];
}

export interface DoctorFilter {
  specialtyId: string | null;
  hospital: string | null;
  area: string | null;
  openToday: boolean;
  query: string;
}

export const EMPTY_FILTER: DoctorFilter = {
  specialtyId: null,
  hospital: null,
  area: null,
  openToday: false,
  query: '',
};

/** Lower case, trimmed, single spaces: how two spellings of one name are told to be equal. */
export function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function isOpenToday(place: DoctorPlace, weekday: number): boolean {
  return place.days.includes(weekday);
}

/** Whole years of experience in `year`, or null when the start year is unknown or in the future. */
export function experienceYears(practisingSince: number | null, year: number): number | null {
  if (practisingSince === null || practisingSince > year) return null;
  return year - practisingSince;
}

/** Number of doctors per specialty id. */
export function specialtyCounts(doctors: readonly Doctor[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const d of doctors) counts.set(d.specialtyId, (counts.get(d.specialtyId) ?? 0) + 1);
  return counts;
}

function matchesQuery(d: Doctor, query: string, specialtyLabel: string): boolean {
  const q = normalizeText(query);
  if (q === '') return true;
  const haystack = [
    d.nameEn,
    d.nameBn ?? '',
    specialtyLabel,
    ...d.places.flatMap((p) => [p.hospital, p.branch ?? '', p.area]),
  ].map(normalizeText);
  return haystack.some((h) => h.includes(q));
}

/**
 * Doctors that match every part of the filter. Hospital, area and "open today" must hold at the
 * same place, so a doctor who sits at one hospital on Friday and another on Monday is not
 * offered for "that other hospital, open on Friday".
 */
export function filterDoctors(
  doctors: readonly Doctor[],
  filter: DoctorFilter,
  weekday: number,
  specialtyLabel: (specialtyId: string) => string,
): Doctor[] {
  return doctors.filter((d) => {
    if (filter.specialtyId !== null && d.specialtyId !== filter.specialtyId) return false;
    if (!matchesQuery(d, filter.query, specialtyLabel(d.specialtyId))) return false;
    return d.places.some(
      (p) =>
        (filter.hospital === null || p.hospital === filter.hospital) &&
        (filter.area === null || p.area === filter.area) &&
        (!filter.openToday || isOpenToday(p, weekday)),
    );
  });
}

export interface Facet {
  name: string;
  count: number;
}

function rank(counts: Map<string, number>): Facet[] {
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Hospitals and areas of these doctors with how many doctors each has, biggest first. */
export function facetsFor(doctors: readonly Doctor[]): { hospitals: Facet[]; areas: Facet[] } {
  const hospitals = new Map<string, number>();
  const areas = new Map<string, number>();
  for (const d of doctors) {
    // A doctor counts once per hospital and once per area, even with two chambers there.
    for (const h of new Set(d.places.map((p) => p.hospital)))
      hospitals.set(h, (hospitals.get(h) ?? 0) + 1);
    for (const a of new Set(d.places.map((p) => p.area))) areas.set(a, (areas.get(a) ?? 0) + 1);
  }
  return { hospitals: rank(hospitals), areas: rank(areas) };
}

export type SuggestionKind = 'doctor' | 'specialty' | 'hospital' | 'area';

export interface Suggestion {
  kind: SuggestionKind;
  /** What to filter by when chosen: a doctor id, specialty id, hospital name or area. */
  id: string;
  label: string;
}

/**
 * Entries to offer while typing: names that start with the text first, then names with a word
 * that starts with it, then names that contain it. One entry per kind and spelling.
 */
export function suggest(candidates: readonly Suggestion[], typed: string, limit = 6): Suggestion[] {
  const q = normalizeText(typed);
  if (q === '') return [];
  const seen = new Set<string>();
  const ranked: { suggestion: Suggestion; score: number; order: number }[] = [];
  candidates.forEach((suggestion, order) => {
    const name = normalizeText(suggestion.label);
    let score: number;
    if (name.startsWith(q)) score = 0;
    else if (name.split(/[\s·,.-]+/).some((word) => word.startsWith(q))) score = 1;
    else if (name.includes(q)) score = 2;
    else return;
    const key = `${suggestion.kind}:${name}`;
    if (seen.has(key)) return;
    seen.add(key);
    ranked.push({ suggestion, score, order });
  });
  return ranked
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map((r) => r.suggestion);
}
