import { MEDICATION_FORMS } from '../types';
import { searchCatalog, type CatalogEntry } from '../medicine-catalog';

import catalog from '../../lib/medicine-catalog.json';

const sample: CatalogEntry[] = [
  { name: 'Napa', generic: 'Paracetamol', form: 'tablet' },
  { name: 'Napa Extra', generic: 'Paracetamol + Caffeine', form: 'tablet' },
  { name: 'Ace', generic: 'Paracetamol', form: 'tablet' },
  { name: 'Paracetamol', generic: null, form: 'tablet' },
  { name: 'Paracetamol', generic: null, form: 'syrup' },
  { name: 'Seclo', generic: 'Omeprazole', form: 'capsule' },
  { name: 'Omeprazole', generic: null, form: 'capsule' },
];

describe('searchCatalog', () => {
  it('needs at least two characters', () => {
    expect(searchCatalog(sample, '')).toEqual([]);
    expect(searchCatalog(sample, ' n ')).toEqual([]);
  });

  it('matches the start of the name, ignoring case and spaces around', () => {
    expect(searchCatalog(sample, '  NAP ').map((e) => e.name)).toEqual(['Napa', 'Napa Extra']);
  });

  it('puts name matches before generic-name matches', () => {
    const names = searchCatalog(sample, 'par').map((e) => `${e.name}/${e.form}`);
    expect(names.slice(0, 2)).toEqual(['Paracetamol/tablet', 'Paracetamol/syrup']);
  });

  it('finds a brand by its generic name', () => {
    const names = searchCatalog(sample, 'omep').map((e) => e.name);
    expect(names).toEqual(['Omeprazole', 'Seclo']);
  });

  it('matches the start of a later word', () => {
    expect(searchCatalog(sample, 'extra').map((e) => e.name)).toEqual(['Napa Extra']);
  });

  it('limits the number of results', () => {
    expect(searchCatalog(sample, 'pa', 2)).toHaveLength(2);
  });

  it('hides a suggestion that already equals what was typed exactly', () => {
    expect(searchCatalog(sample, 'seclo', 5, { name: 'Seclo', form: 'capsule' })).toEqual([]);
  });

  it('returns nothing for text that matches nothing', () => {
    expect(searchCatalog(sample, 'zzz')).toEqual([]);
  });
});

describe('bundled medicine list', () => {
  const entries = catalog as CatalogEntry[];

  it('has only valid forms and non-empty names', () => {
    for (const e of entries) {
      expect(e.name.trim().length).toBeGreaterThan(0);
      expect(e.name.length).toBeLessThanOrEqual(100);
      expect(MEDICATION_FORMS).toContain(e.form);
    }
  });

  it('has no duplicate name and form', () => {
    const keys = entries.map((e) => `${e.name.toLowerCase()}|${e.form}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('finds common brands and generics', () => {
    expect(searchCatalog(entries, 'napa')[0]?.generic).toBe('Paracetamol');
    expect(searchCatalog(entries, 'metformin').some((e) => e.form === 'tablet')).toBe(true);
  });
});
