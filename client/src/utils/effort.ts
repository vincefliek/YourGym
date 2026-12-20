import { EffortLabel, EffortOption, Rpe } from '../model/types';

export const MIN_RPE: Rpe = 1;
export const MAX_RPE: Rpe = 10;

/**
 * Quick-pick options shown in the UI.
 * Each label stores a concrete RPE value, so new intermediate
 * options (e.g. 8.5) can be added later without data changes.
 */
export const EFFORT_OPTIONS: ReadonlyArray<EffortOption> = [
  { label: 'easy', rpe: 7 },
  { label: 'ok', rpe: 8 },
  { label: 'hard', rpe: 9 },
];

/**
 * Converts any RPE value into the label of its range:
 * - easy: < 7.5
 * - ok:   7.5 .. < 8.5
 * - hard: >= 8.5
 */
export const rpeToEffortLabel = (
  rpe: Rpe | null | undefined,
): EffortLabel | null => {
  if (rpe === null || rpe === undefined) return null;
  if (rpe < 7.5) return 'easy';
  if (rpe < 8.5) return 'ok';
  return 'hard';
};

export const effortLabelToRpe = (label: EffortLabel): Rpe => {
  const option = EFFORT_OPTIONS.find((it) => it.label === label);
  if (!option) {
    throw new Error(`[effort] unknown effort label: ${label}`);
  }
  return option.rpe;
};
