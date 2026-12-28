import { workoutHighlight, type PastWorkout } from '../workout-highlight';

const past = (sport: PastWorkout['sport'], km: number, minutes: number): PastWorkout => ({
  sport,
  distanceM: km * 1000,
  movingMs: minutes * 60_000,
});

describe('workoutHighlight', () => {
  it('is the longest yet when it beats every earlier workout of the same sport', () => {
    const now = past('run', 6, 40);
    expect(
      workoutHighlight(now, [past('run', 5, 30), past('run', 3, 18), past('walk', 20, 200)]),
    ).toBe('longest');
  });

  it('is not the longest on a first workout or a shorter one', () => {
    expect(workoutHighlight(past('run', 6, 40), [])).toBe('km5');
    expect(workoutHighlight(past('run', 4, 40), [past('run', 5, 30)])).toBeNull();
  });

  it('is the fastest yet when the pace beats earlier runs of at least 1 km', () => {
    const now = past('run', 3, 15); // 5:00 per km
    const earlier = [past('run', 5, 30), past('run', 4, 24)]; // 6:00 per km
    expect(workoutHighlight(now, earlier)).toBe('fastest');
  });

  it('ignores very short earlier workouts when judging pace', () => {
    const now = past('run', 3, 21); // 7:00 per km, slower than the 1 km one
    expect(workoutHighlight(now, [past('run', 0.2, 0.5), past('run', 4, 20)])).toBeNull();
  });

  it('names the largest milestone reached when nothing else stands out', () => {
    const slow = [past('run', 30, 150)];
    expect(workoutHighlight(past('run', 5.2, 40), slow)).toBe('km5');
    expect(workoutHighlight(past('run', 10.4, 80), slow)).toBe('km10');
    expect(workoutHighlight(past('run', 21.2, 200), slow)).toBe('half');
    expect(workoutHighlight(past('run', 42.3, 400), [past('run', 50, 300)])).toBe('full');
  });

  it('gives nothing for a short first workout', () => {
    expect(workoutHighlight(past('walk', 1.2, 15), [])).toBeNull();
  });
});
