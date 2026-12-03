/** Academic and clinical ranks shown on a doctor's card, with their Bangla names. */
export interface Designation {
  id: string;
  en: string;
  bn: string;
}

export const DESIGNATIONS: readonly Designation[] = [
  { id: 'professor', en: 'Professor', bn: 'অধ্যাপক' },
  { id: 'associate_professor', en: 'Associate Professor', bn: 'সহযোগী অধ্যাপক' },
  { id: 'assistant_professor', en: 'Assistant Professor', bn: 'সহকারী অধ্যাপক' },
  { id: 'senior_consultant', en: 'Senior Consultant', bn: 'সিনিয়র কনসালট্যান্ট' },
  { id: 'consultant', en: 'Consultant', bn: 'কনসালট্যান্ট' },
];

export function designationName(id: string | null, language: string): string | null {
  if (id === null) return null;
  const d = DESIGNATIONS.find((x) => x.id === id);
  if (!d) return null;
  return language === 'bn' ? d.bn : d.en;
}
