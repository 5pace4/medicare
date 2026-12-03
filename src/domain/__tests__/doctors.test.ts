import {
  EMPTY_FILTER,
  experienceYears,
  facetsFor,
  filterDoctors,
  isOpenToday,
  normalizeText,
  specialtyCounts,
  suggest,
  type Doctor,
  type DoctorPlace,
} from '../doctors';

const place = (over: Partial<DoctorPlace> = {}): DoctorPlace => ({
  hospital: 'Alpha Hospital',
  address: 'Road 1',
  area: 'Dhaka · Gulshan',
  phone: null,
  days: [6, 1, 3],
  opens: '17:00',
  closes: '21:00',
  bookingUrl: null,
  ...over,
});

const doctor = (id: string, specialtyId: string, places: DoctorPlace[], nameEn = id): Doctor => ({
  id,
  nameEn,
  nameBn: null,
  specialtyId,
  designationId: null,
  practisingSince: null,
  qualifications: 'MBBS',
  places,
});

const label = (id: string) => ({ cardio: 'Cardiology', eye: 'Eye', med: 'Medicine' })[id] ?? id;

const doctors: Doctor[] = [
  doctor('d1', 'cardio', [place()], 'Dr. One'),
  doctor(
    'd2',
    'cardio',
    [place({ hospital: 'Beta Clinic', area: 'Dhaka · Dhanmondi', days: [0, 2] })],
    'Dr. Two',
  ),
  doctor(
    'd3',
    'eye',
    [place({ hospital: 'Beta Clinic', area: 'Dhaka · Dhanmondi', days: [6] })],
    'Dr. Three',
  ),
  doctor(
    'd4',
    'med',
    [
      place({ days: [5] }),
      place({ hospital: 'Gamma Care', area: 'Chattogram · Agrabad', days: [1] }),
    ],
    'Dr. Four',
  ),
];

describe('normalizeText', () => {
  it('ignores case and extra spaces', () => {
    expect(normalizeText('  Square   HOSPITAL ')).toBe('square hospital');
  });
});

describe('experienceYears', () => {
  it('counts whole years since the doctor started practising', () => {
    expect(experienceYears(2004, 2026)).toBe(22);
    expect(experienceYears(2026, 2026)).toBe(0);
  });

  it('is unknown without a start year or with one in the future', () => {
    expect(experienceYears(null, 2026)).toBeNull();
    expect(experienceYears(2030, 2026)).toBeNull();
  });
});

describe('isOpenToday', () => {
  it('is true on a chamber day only', () => {
    const p = place({ days: [6, 1] });
    expect(isOpenToday(p, 6)).toBe(true);
    expect(isOpenToday(p, 2)).toBe(false);
  });
});

describe('specialtyCounts', () => {
  it('counts doctors per specialty', () => {
    expect(specialtyCounts(doctors)).toEqual(
      new Map([
        ['cardio', 2],
        ['eye', 1],
        ['med', 1],
      ]),
    );
  });
});

describe('filterDoctors', () => {
  const run = (over: Partial<typeof EMPTY_FILTER>, weekday = 6) =>
    filterDoctors(doctors, { ...EMPTY_FILTER, ...over }, weekday, label).map((d) => d.id);

  it('returns everyone without a filter', () => {
    expect(run({})).toEqual(['d1', 'd2', 'd3', 'd4']);
  });

  it('filters by specialty', () => {
    expect(run({ specialtyId: 'cardio' })).toEqual(['d1', 'd2']);
  });

  it('filters by hospital and by area', () => {
    expect(run({ hospital: 'Beta Clinic' })).toEqual(['d2', 'd3']);
    expect(run({ area: 'Chattogram · Agrabad' })).toEqual(['d4']);
  });

  it('applies hospital and chamber day to the same place', () => {
    // d4 sits at Alpha on Friday (5) and at Gamma on Monday (1), never at Gamma on Friday.
    expect(run({ hospital: 'Gamma Care', openToday: true }, 5)).toEqual([]);
    expect(run({ hospital: 'Gamma Care', openToday: true }, 1)).toEqual(['d4']);
  });

  it('keeps doctors whose chamber is open today', () => {
    expect(run({ openToday: true }, 6)).toEqual(['d1', 'd3']);
  });

  it('searches name, specialty, hospital and area, ignoring case', () => {
    expect(run({ query: 'dr. t' })).toEqual(['d2', 'd3']);
    expect(run({ query: 'CARDIO' })).toEqual(['d1', 'd2']);
    expect(run({ query: 'agrabad' })).toEqual(['d4']);
    expect(run({ query: 'beta' })).toEqual(['d2', 'd3']);
  });

  it('combines filters', () => {
    expect(run({ specialtyId: 'cardio', hospital: 'Beta Clinic' })).toEqual(['d2']);
  });
});

describe('facetsFor', () => {
  it('lists hospitals and areas of the given doctors with counts, biggest first', () => {
    const f = facetsFor(doctors);
    expect(f.hospitals[0]).toEqual({ name: 'Alpha Hospital', count: 2 });
    expect(f.hospitals.map((h) => h.name)).toEqual(['Alpha Hospital', 'Beta Clinic', 'Gamma Care']);
    expect(f.areas.map((a) => a.name)).toEqual([
      'Dhaka · Dhanmondi',
      'Dhaka · Gulshan',
      'Chattogram · Agrabad',
    ]);
  });
});

describe('suggest', () => {
  const candidates = [
    { kind: 'hospital' as const, id: 'Square Hospital', label: 'Square Hospital' },
    { kind: 'hospital' as const, id: 'City Square Clinic', label: 'City Square Clinic' },
    { kind: 'specialty' as const, id: 'cardio', label: 'Cardiology' },
    { kind: 'area' as const, id: 'Dhaka · Gulshan', label: 'Dhaka · Gulshan' },
    { kind: 'doctor' as const, id: 'd1', label: 'Dr. Sq Test' },
  ];

  it('offers nothing for an empty box', () => {
    expect(suggest(candidates, '  ')).toEqual([]);
  });

  it('puts names that start with the text first, then words, then anywhere', () => {
    expect(suggest(candidates, 'sq').map((s) => s.label)).toEqual([
      'Square Hospital',
      'City Square Clinic',
      'Dr. Sq Test',
    ]);
  });

  it('matches in the middle of a name last', () => {
    expect(suggest(candidates, 'ulshan').map((s) => s.label)).toEqual(['Dhaka · Gulshan']);
  });

  it('limits the list and keeps one entry per name', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      kind: 'area' as const,
      id: `a${i}`,
      label: `Area ${i}`,
    }));
    expect(suggest(many, 'area', 4)).toHaveLength(4);
    expect(
      suggest(
        [...candidates, { kind: 'hospital', id: 'x', label: 'square  hospital' }],
        'square hos',
      ),
    ).toHaveLength(1);
  });
});
