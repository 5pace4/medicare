import { addSteps } from '../steps';

describe('addSteps', () => {
  it('adds the steps taken since the baseline', () => {
    expect(addSteps(100, 5000, 5340)).toBe(440);
  });

  it('keeps the total when there is no baseline or no reading', () => {
    expect(addSteps(100, null, 5340)).toBe(100);
    expect(addSteps(100, 5000, null)).toBe(100);
  });

  it('ignores a reading lower than the baseline (the phone restarted)', () => {
    expect(addSteps(100, 5000, 30)).toBe(100);
  });

  it('stays unknown when the workout never had a step count', () => {
    expect(addSteps(null, 5000, 5340)).toBeNull();
  });
});
