import { effort as effortUtils, programFormat } from '../../../utils';
import {
  AutoregulatedBlock,
  AutoregulatedExercise,
  DoneBlock,
  PlanBlock,
  Program,
  ProgramExercise,
  ProgramLift,
  Set,
} from '../../types';
import {
  findLift,
  findSession,
  getBlockEffort,
  getMaxWeight,
  getSessionDoneEvents,
} from './programUtils';

interface Context {
  /** name of the exercise -> its last weight in the history of trainings */
  lastWeights?: Record<string, number>;
  /** sets of the workout that is in progress */
  inProgressSets?: Set[];
}

interface ChosenWeight {
  weight: number;
  reason: string;
}

/**
 * Fills a session of the plan with concrete weights.
 *
 * It's a pure function: the plan and its events go in, weights go out.
 * No network and no hidden state, so it works offline.
 */
export const autoregulateSession = (
  program: Program,
  sessionId: string,
  { lastWeights = {}, inProgressSets = [] }: Context = {},
): AutoregulatedExercise[] => {
  const found = findSession(program, sessionId);

  if (!found) return [];

  const { week, session } = found;
  const doneEvents = getSessionDoneEvents(program);
  const doneSetsToday = inProgressSets.filter((it) => it.done && it.plan);

  /** results of the lift from the closest previous week */
  const getPreviousWeek = (liftId: string): DoneBlock[] => {
    for (const event of doneEvents) {
      if (event.week >= week) continue;
      const blocks = event.blocks.filter(
        (it) => it.liftId === liftId && it.sets.length,
      );
      if (blocks.length) return blocks;
    }
    return [];
  };

  /** result of the same block when the week is being repeated */
  const getPreviousAttempt = (blockId: string): DoneBlock | null => {
    for (const event of doneEvents) {
      if (event.sessionId !== sessionId) continue;
      const block = event.blocks.find(
        (it) => it.blockId === blockId && it.sets.length,
      );
      if (block) return block;
    }
    return null;
  };

  const getLastWeight = (
    lift: ProgramLift,
    block: PlanBlock,
  ): number | null => {
    const allBlocks = doneEvents.flatMap((event) =>
      event.blocks.filter((it) => it.liftId === lift.id && it.sets.length),
    );
    const last =
      allBlocks.find((it) => it.role === block.role) ??
      // there was no such block yet, e.g. a test after weeks of singles
      allBlocks.find((it) => it.role === 'top') ??
      allBlocks[0];

    return last ? getMaxWeight(last.sets) : (lastWeights[lift.name] ?? null);
  };

  const isRequirementMet = ({ topRequires }: PlanBlock): boolean => {
    if (!topRequires) return true;

    const { blockId, weight, maxRpe } = topRequires;
    const setsToday = doneSetsToday.filter(
      (it) => it.plan?.blockId === blockId,
    );
    const sets = setsToday.length
      ? setsToday
      : (doneEvents
          .flatMap((event) => event.blocks)
          .find((it) => it.blockId === blockId)?.sets ?? []);

    return sets.some(
      (it) => it.weight >= weight && Boolean(it.effort) && it.effort! <= maxRpe,
    );
  };

  const chooseFromRange = (
    block: PlanBlock,
    lift: ProgramLift,
    previousWeek: DoneBlock[],
  ): ChosenWeight => {
    const { min, max } = block.weight!;
    const isRange = min !== max;

    if (block.role === 'test' && block.topRequires) {
      return isRequirementMet(block)
        ? { weight: max, reason: 'the previous set was good → top' }
        : {
            weight: min,
            reason: `${max} kg only after ${block.topRequires.weight} kg ${effortUtils.rpeToEffortLabel(block.topRequires.maxRpe)}`,
          };
    }

    const attempt = getPreviousAttempt(block.id);

    if (attempt) {
      const weight = attempt.prescribedKg ?? getMaxWeight(attempt.sets)!;
      return getBlockEffort(attempt.sets, lift) === 'hard'
        ? {
            weight: Math.min(min, weight),
            reason: 'week is repeated, it was hard → bottom of the range',
          }
        : {
            weight: Math.min(max, weight),
            reason: 'week is repeated → the same weight',
          };
    }

    const sameBlock = previousWeek.find((it) => it.role === block.role);
    const reference =
      sameBlock ?? previousWeek.find((it) => it.role === 'work') ?? null;
    const lastWeight = reference ? getMaxWeight(reference.sets) : null;
    let effort = reference ? getBlockEffort(reference.sets, lift) : null;

    if (
      effort === 'easy' &&
      reference!.prescribedKg !== null &&
      lastWeight! < reference!.prescribedKg
    ) {
      // it was easy because the weight was lower than planned
      effort = 'ok';
    }

    if (
      effort === 'hard' &&
      sameBlock &&
      sameBlock.minKg !== null &&
      lastWeight! <= sameBlock.minKg &&
      lastWeight! < min
    ) {
      return {
        weight: lastWeight!,
        reason: 'last week hard at the bottom → repeat the weight',
      };
    }

    let chosen: ChosenWeight;

    if (!isRange) {
      chosen = { weight: min, reason: 'as planned' };
    } else if (effort === 'easy') {
      chosen = { weight: max, reason: 'last week easy → top of the range' };
    } else if (effort === 'ok') {
      const middle =
        Math.floor((min + max) / 2 / lift.stepKg + 1e-9) * lift.stepKg;
      chosen = {
        weight: Math.max(min, middle),
        reason: 'last week ok → middle of the range',
      };
    } else if (effort === 'hard') {
      chosen = { weight: min, reason: 'last week hard → bottom of the range' };
    } else {
      chosen = {
        weight: min,
        reason: 'no effort from last week → bottom of the range',
      };
    }

    if (isRange && chosen.weight >= max && !isRequirementMet(block)) {
      const { weight, maxRpe } = block.topRequires!;
      return {
        weight: min,
        reason: `${max} kg only after ${weight} kg ${effortUtils.rpeToEffortLabel(maxRpe)}`,
      };
    }

    return chosen;
  };

  const autoregulateBlock = (
    block: PlanBlock,
    lift: ProgramLift,
    exercise: ProgramExercise,
    previousWeek: DoneBlock[],
  ): AutoregulatedBlock => {
    const { stepKg } = lift;
    const { weightChange } = exercise;
    const lastWeight = getLastWeight(lift, block);

    let { weight, reason }: ChosenWeight = block.weight
      ? chooseFromRange(block, lift, previousWeek)
      : {
          weight: lastWeight ?? 0,
          reason:
            lastWeight === null ? 'choose the weight yourself' : 'last weight',
        };

    if (block.capKg !== null && weight > block.capKg) {
      weight = block.capKg;
      reason = 'limit of the plan';
    }

    const prescribedKg = block.weight ? weight : null;

    if (weightChange?.type === 'holdLast') {
      if (lastWeight !== null && lastWeight < weight) {
        weight = lastWeight;
        reason = 'hold the last weight';
      }
    } else if (weightChange && weight > 0) {
      const changed =
        weightChange.type === 'kg'
          ? weight + weightChange.value
          : Math.round((weight * (1 + weightChange.value / 100)) / stepKg) *
            stepKg;
      weight = Math.max(0, changed);
      reason += `, ${programFormat.formatWeightChange(weightChange)} today`;
    }

    const isTopHardToday =
      lift.hardTopLowersWork &&
      block.role === 'work' &&
      exercise.blocks
        .filter((it) => it.role === 'top')
        .some((top) =>
          doneSetsToday.some(
            (it) =>
              it.plan?.blockId === top.id &&
              effortUtils.rpeToEffortLabel(it.effort) === 'hard',
          ),
        );

    if (isTopHardToday) {
      weight = Math.max(0, weight - stepKg);
      reason = `top set was hard → −${stepKg} kg`;
    }

    const isWholeWeekEasy =
      previousWeek.length > 0 &&
      previousWeek.every(
        (it) =>
          it.sets.every(
            (set) => effortUtils.rpeToEffortLabel(set.effort) === 'easy',
          ) &&
          (it.prescribedKg === null ||
            getMaxWeight(it.sets)! >= it.prescribedKg),
      );
    const canOfferOverPlan =
      lift.allowOverPlan &&
      isWholeWeekEasy &&
      block.role !== 'test' &&
      weight === block.weight?.max &&
      weight + stepKg <= (block.capKg ?? Infinity);

    return {
      block,
      weight,
      prescribedKg,
      reason,
      overPlanKg: canOfferOverPlan ? weight + stepKg : null,
    };
  };

  return session.exercises.flatMap((exercise) => {
    const lift = findLift(program, exercise.liftId);

    if (!lift) return [];

    const previousWeek = getPreviousWeek(lift.id);

    return [
      {
        lift,
        exercise,
        blocks: exercise.blocks.map((block) =>
          autoregulateBlock(block, lift, exercise, previousWeek),
        ),
      },
    ];
  });
};
