import {
  EffortLabel,
  NumberRange,
  PlanBlock,
  WeightChange,
} from '../model/types';
import { EFFORT_OPTIONS, rpeToEffortLabel } from './effort';

/** "85–87.5" or just "85" */
export const formatRange = ({ min, max }: NumberRange): string =>
  min === max ? `${min}` : `${min}–${max}`;

/** ["ok"] or ["easy", "ok"] */
export const getEffortTargetLabels = ({
  targetRpe,
}: Pick<PlanBlock, 'targetRpe'>): EffortLabel[] =>
  EFFORT_OPTIONS.map((it) => it.label).filter(
    (label) =>
      label === rpeToEffortLabel(targetRpe.min) ||
      label === rpeToEffortLabel(targetRpe.max),
  );

/** "3 × 4 × 90–92.5 kg" */
export const formatBlock = (block: PlanBlock): string => {
  const sets = formatRange({
    min: block.sets,
    max: block.sets + block.optionalSets,
  });
  const weight = block.weight
    ? `${formatRange(block.weight)} kg`
    : 'last weight';

  return `${sets} × ${formatRange(block.reps)} × ${weight}`;
};

/** "Single", "Work sets" */
export const formatBlockName = ({ role, reps }: PlanBlock): string => {
  if (role === 'test') return 'Attempt';
  if (role === 'work') return 'Work sets';
  if (reps.max === 1) return 'Single';
  if (reps.max === 2) return 'Double';
  return 'Top set';
};

/** "rest 3–5 min" */
export const formatRest = (restSec: NumberRange): string =>
  `rest ${formatRange({ min: restSec.min / 60, max: restSec.max / 60 })} min`;

export const formatDaysAgo = (days: number): string => {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
};

/** "+2.5 kg", "−5%" */
export const formatWeightChange = (weightChange: WeightChange): string => {
  if (weightChange.type === 'holdLast') return 'hold the last weight';

  const { type, value } = weightChange;
  const sign = value > 0 ? '+' : '−';

  return `${sign}${Math.abs(value)}${type === 'kg' ? ' kg' : '%'}`;
};
