import { EFFORT_OPTIONS, effortLabelToRpe, rpeToEffortLabel } from './effort';

describe('utils/effort', () => {
  test.each([
    [null, null],
    [undefined, null],
    [1, 'easy'],
    [7, 'easy'],
    [7.4, 'easy'],
    [7.5, 'ok'],
    [8, 'ok'],
    [8.4, 'ok'],
    [8.5, 'hard'],
    [9, 'hard'],
    [10, 'hard'],
  ])('rpeToEffortLabel(%p) -> %p', (rpe, label) => {
    expect(rpeToEffortLabel(rpe)).toBe(label);
  });

  test('effortLabelToRpe maps every option to its own RPE', () => {
    EFFORT_OPTIONS.forEach(({ label, rpe }) => {
      expect(effortLabelToRpe(label)).toBe(rpe);
      // round trip: RPE of an option maps back to the same label
      expect(rpeToEffortLabel(rpe)).toBe(label);
    });
  });

  test('effortLabelToRpe throws on unknown label', () => {
    expect(() => effortLabelToRpe('unknown' as any)).toThrow();
  });
});
