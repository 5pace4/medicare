/** Specialties the directory groups doctors by, with their Bangla names. */
export interface Specialty {
  id: string;
  en: string;
  bn: string;
}

export const SPECIALTIES: readonly Specialty[] = [
  { id: 'medicine', en: 'Medicine', bn: 'মেডিসিন' },
  { id: 'cardiology', en: 'Cardiology', bn: 'হৃদরোগ' },
  { id: 'gynecology', en: 'Gynecology & Obstetrics', bn: 'গাইনি ও প্রসূতি' },
  { id: 'pediatrics', en: 'Pediatrics', bn: 'শিশুরোগ' },
  { id: 'orthopedics', en: 'Orthopedics', bn: 'অর্থোপেডিক্স' },
  { id: 'neurology', en: 'Neurology', bn: 'স্নায়ুরোগ' },
  { id: 'dermatology', en: 'Dermatology', bn: 'চর্মরোগ' },
  { id: 'ent', en: 'ENT', bn: 'নাক, কান ও গলা' },
  { id: 'eye', en: 'Eye', bn: 'চক্ষুরোগ' },
  { id: 'urology', en: 'Urology', bn: 'ইউরোলজি' },
  { id: 'endocrinology', en: 'Diabetes & Hormones', bn: 'ডায়াবেটিস ও হরমোন' },
  { id: 'psychiatry', en: 'Psychiatry', bn: 'মনোরোগ' },
  { id: 'dental', en: 'Dental', bn: 'দন্তরোগ' },
  { id: 'chest', en: 'Chest & Lungs', bn: 'বক্ষব্যাধি' },
  { id: 'gastroenterology', en: 'Gastroenterology', bn: 'গ্যাস্ট্রোএন্টারোলজি' },
  { id: 'surgery', en: 'Surgery', bn: 'সার্জারি' },
  { id: 'nephrology', en: 'Kidney', bn: 'কিডনিরোগ' },
  { id: 'oncology', en: 'Cancer', bn: 'ক্যান্সার' },
];

export function specialtyName(id: string, language: string): string {
  const s = SPECIALTIES.find((x) => x.id === id);
  if (!s) return id;
  return language === 'bn' ? s.bn : s.en;
}
