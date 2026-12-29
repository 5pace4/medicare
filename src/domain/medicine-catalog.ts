import type { MedicationForm } from './types';

/**
 * One suggestion for the medicine name field. `generic` is the active ingredient of a brand and
 * null for an entry that is itself a generic name. The list is only a convenience for typing: it
 * says nothing about dose, equivalence between brands, or what a person should take.
 */
export interface CatalogEntry {
  name: string;
  generic: string | null;
  form: MedicationForm;
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

/** Lowest rank is best: start of the name, start of the generic, start of a later word. */
function rank(entry: CatalogEntry, q: string): number {
  const name = normalize(entry.name);
  const generic = entry.generic ? normalize(entry.generic) : '';
  if (name.startsWith(q)) return 0;
  if (generic.startsWith(q)) return 1;
  const wordStart = (text: string) => text.split(/[\s+\-/()]+/).some((w) => w.startsWith(q));
  if (wordStart(name) || wordStart(generic)) return 2;
  return -1;
}

/**
 * Suggestions for what has been typed so far. Needs two characters. `current` is the name and form
 * already filled in: an entry that equals it exactly is left out, so picking a suggestion makes
 * the list go away.
 */
export function searchCatalog(
  entries: readonly CatalogEntry[],
  query: string,
  limit = 5,
  current?: { name: string; form: MedicationForm },
): CatalogEntry[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const scored: { entry: CatalogEntry; rank: number; index: number }[] = [];
  entries.forEach((entry, index) => {
    if (current && normalize(entry.name) === normalize(current.name) && entry.form === current.form)
      return;
    const r = rank(entry, q);
    if (r >= 0) scored.push({ entry, rank: r, index });
  });
  scored.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return scored.slice(0, limit).map((s) => s.entry);
}
