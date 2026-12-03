import type { Doctor, DoctorPlace } from '@/domain/doctors';

/**
 * DUMMY DATA, only for designing the Doctors page. Every doctor, hospital, phone number and
 * link below is made up. It is replaced by the read-only doctor database that will ship with the
 * app; nothing here may be shown as real. The Doctors page says so on screen.
 */

const place = (
  hospital: string,
  area: string,
  address: string,
  days: number[],
  opens: string,
  closes: string,
  extra: Partial<DoctorPlace> = {},
): DoctorPlace => ({
  hospital,
  address,
  area,
  phone: null,
  days,
  opens,
  closes,
  bookingUrl: null,
  ...extra,
});

const GREEN = 'Green Life Hospital';
const MEDI = 'Medi Care Clinic';
const PADMA = 'Padma Specialized Hospital';
const KARNA = 'Karnaphuli Medical Centre';
const SURMA = 'Surma Clinic';
const DHAN = 'Dhaka · Dhanmondi';
const GULS = 'Dhaka · Gulshan';
const MIRP = 'Dhaka · Mirpur';
const CTG = 'Chattogram · Agrabad';
const SYL = 'Sylhet · Zindabazar';

const BOOK = 'https://example.com/book';

export const SAMPLE_DOCTORS: readonly Doctor[] = [
  {
    id: 's01',
    nameEn: 'Dr. Anika Rahman',
    nameBn: 'ডা. অনিকা রহমান',
    specialtyId: 'cardiology',
    qualifications: 'MBBS, FCPS (Cardiology)',
    designationId: 'professor',
    practisingSince: 2004,
    places: [
      place(GREEN, GULS, 'Road 12, Gulshan 1', [6, 1, 3], '17:00', '21:00', {
        phone: '02-0000001',
        bookingUrl: BOOK,
      }),
    ],
  },
  {
    id: 's02',
    nameEn: 'Dr. Tanvir Chowdhury',
    nameBn: 'ডা. তানভীর চৌধুরী',
    specialtyId: 'cardiology',
    qualifications: 'MBBS, MD (Cardiology)',
    designationId: 'associate_professor',
    practisingSince: 2010,
    places: [
      place(PADMA, DHAN, 'Satmasjid Road, Dhanmondi', [0, 2, 4], '16:00', '20:00', {
        phone: '02-0000002',
      }),
      place(MEDI, MIRP, 'Section 10, Mirpur', [5], '10:00', '13:00'),
    ],
  },
  {
    id: 's03',
    nameEn: 'Dr. Mahfuza Sultana',
    nameBn: 'ডা. মাহফুজা সুলতানা',
    specialtyId: 'cardiology',
    qualifications: 'MBBS, MD (Cardiology)',
    designationId: 'consultant',
    practisingSince: 2012,
    places: [
      place(KARNA, CTG, 'CDA Avenue, Agrabad', [6, 2], '18:00', '21:00', { phone: '031-0000003' }),
    ],
  },
  {
    id: 's04',
    nameEn: 'Dr. Rafiq Hasan',
    nameBn: 'ডা. রফিক হাসান',
    specialtyId: 'medicine',
    qualifications: 'MBBS, FCPS (Medicine)',
    designationId: 'professor',
    practisingSince: 2000,
    places: [
      place(MEDI, DHAN, 'Mirpur Road, Dhanmondi', [6, 0, 1], '18:00', '21:00', {
        phone: '02-0000004',
        bookingUrl: BOOK,
      }),
    ],
  },
  {
    id: 's05',
    nameEn: 'Dr. Nusrat Jahan',
    nameBn: 'ডা. নুসরাত জাহান',
    specialtyId: 'medicine',
    qualifications: 'MBBS, MD (Internal Medicine)',
    designationId: 'assistant_professor',
    practisingSince: 2014,
    places: [place(GREEN, GULS, 'Road 12, Gulshan 1', [1, 4], '15:00', '18:00')],
  },
  {
    id: 's06',
    nameEn: 'Dr. Shahana Parveen',
    nameBn: 'ডা. শাহানা পারভীন',
    specialtyId: 'gynecology',
    qualifications: 'MBBS, FCPS (Obs & Gynae)',
    designationId: 'professor',
    practisingSince: 2001,
    places: [
      place(PADMA, DHAN, 'Satmasjid Road, Dhanmondi', [6, 2, 4], '16:00', '20:00', {
        phone: '02-0000006',
        bookingUrl: BOOK,
      }),
    ],
  },
  {
    id: 's07',
    nameEn: 'Dr. Lutfun Nahar',
    nameBn: 'ডা. লুৎফুন নাহার',
    specialtyId: 'gynecology',
    qualifications: 'MBBS, MS (Obs & Gynae)',
    designationId: 'consultant',
    practisingSince: 2009,
    places: [
      place(SURMA, SYL, 'Zindabazar Point, Sylhet', [0, 3], '17:00', '20:00', {
        phone: '0821-0000007',
      }),
    ],
  },
  {
    id: 's08',
    nameEn: 'Dr. Imran Kabir',
    nameBn: 'ডা. ইমরান কবির',
    specialtyId: 'pediatrics',
    qualifications: 'MBBS, DCH',
    designationId: 'senior_consultant',
    practisingSince: 2008,
    places: [
      place(MEDI, MIRP, 'Section 10, Mirpur', [6, 1, 3], '16:00', '19:00', { phone: '02-0000008' }),
    ],
  },
  {
    id: 's09',
    nameEn: 'Dr. Sabrina Akter',
    nameBn: 'ডা. সাবরিনা আক্তার',
    specialtyId: 'pediatrics',
    qualifications: 'MBBS, FCPS (Paediatrics)',
    designationId: 'assistant_professor',
    practisingSince: 2015,
    places: [place(KARNA, CTG, 'CDA Avenue, Agrabad', [0, 2, 4], '17:00', '20:00')],
  },
  {
    id: 's10',
    nameEn: 'Dr. Jamal Uddin',
    nameBn: 'ডা. জামাল উদ্দিন',
    specialtyId: 'orthopedics',
    qualifications: 'MBBS, MS (Orthopaedics)',
    designationId: 'associate_professor',
    practisingSince: 2007,
    places: [
      place(PADMA, DHAN, 'Satmasjid Road, Dhanmondi', [6, 1], '17:00', '20:00', {
        phone: '02-0000010',
      }),
    ],
  },
  {
    id: 's11',
    nameEn: 'Dr. Farhana Islam',
    nameBn: 'ডা. ফারহানা ইসলাম',
    specialtyId: 'eye',
    qualifications: 'MBBS, FCPS (Ophthalmology)',
    designationId: 'consultant',
    practisingSince: 2013,
    places: [
      place(GREEN, GULS, 'Road 12, Gulshan 1', [0, 3], '10:00', '14:00', {
        phone: '02-0000011',
        bookingUrl: BOOK,
      }),
    ],
  },
  {
    id: 's12',
    nameEn: 'Dr. Arif Mahmud',
    nameBn: 'ডা. আরিফ মাহমুদ',
    specialtyId: 'dermatology',
    qualifications: 'MBBS, MD (Dermatology)',
    designationId: 'assistant_professor',
    practisingSince: 2016,
    places: [place(MEDI, DHAN, 'Mirpur Road, Dhanmondi', [6, 2], '18:00', '21:00')],
  },
  {
    id: 's13',
    nameEn: 'Dr. Moushumi Haque',
    nameBn: 'ডা. মৌসুমী হক',
    specialtyId: 'endocrinology',
    qualifications: 'MBBS, MD (Endocrinology)',
    designationId: 'associate_professor',
    practisingSince: 2011,
    places: [
      place(PADMA, DHAN, 'Satmasjid Road, Dhanmondi', [1, 3], '16:00', '19:00', {
        phone: '02-0000013',
      }),
    ],
  },
  {
    id: 's14',
    nameEn: 'Dr. Habibur Rashid',
    nameBn: 'ডা. হাবিবুর রশিদ',
    specialtyId: 'neurology',
    qualifications: 'MBBS, MD (Neurology)',
    designationId: 'professor',
    practisingSince: 2003,
    places: [
      place(GREEN, GULS, 'Road 12, Gulshan 1', [5, 6], '10:00', '13:00', { phone: '02-0000014' }),
    ],
  },
  {
    id: 's15',
    nameEn: 'Dr. Tahmina Khanam',
    nameBn: 'ডা. তাহমিনা খানম',
    specialtyId: 'dental',
    qualifications: 'BDS, MS (Oral Surgery)',
    designationId: 'consultant',
    practisingSince: 2017,
    places: [place(SURMA, SYL, 'Zindabazar Point, Sylhet', [6, 0, 1, 2, 3], '16:00', '20:00')],
  },
  {
    id: 's16',
    nameEn: 'Dr. Kamrul Alam',
    nameBn: 'ডা. কামরুল আলম',
    specialtyId: 'gastroenterology',
    qualifications: 'MBBS, MD (Gastroenterology)',
    designationId: 'senior_consultant',
    practisingSince: 2006,
    places: [
      place(KARNA, CTG, 'CDA Avenue, Agrabad', [1, 4], '17:00', '20:00', { phone: '031-0000016' }),
    ],
  },
];
