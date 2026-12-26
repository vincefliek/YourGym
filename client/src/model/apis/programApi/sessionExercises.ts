import { v4 as uuidv4 } from 'uuid';

import {
  AutoregulatedBlock,
  AutoregulatedExercise,
  DoneBlock,
  Exercise,
  Set,
  SetPlan,
} from '../../types';

const createSetPlan = (
  { block, prescribedKg, reason }: AutoregulatedBlock,
  index: number,
): SetPlan => ({
  blockId: block.id,
  prescribedKg,
  reason,
  isOptional: index >= block.sets,
  isEditedByUser: false,
});

const canBeRecalculated = (set: Set) => !set.done && !set.plan?.isEditedByUser;

/**
 * Fills exercises of the template with sets from the plan.
 * With `current` it updates a workout that is in progress: everything
 * that is done, changed or added by hand stays as is.
 */
export const createSessionExercises = (
  planned: AutoregulatedExercise[],
  current: Exercise[] = [],
): Exercise[] => {
  const plannedExercises = planned.map(({ lift, blocks }): Exercise => {
    const existing = current.find((it) => it.name === lift.name);
    const existingSets = existing?.sets ?? [];
    const plannedBlockIds = blocks.map((it) => it.block.id);

    const plannedSets = blocks.flatMap((planBlock) => {
      const { block, weight } = planBlock;
      const blockSets = existingSets.filter(
        (it) => it.plan?.blockId === block.id,
      );
      const createSet = (index: number): Set => ({
        id: uuidv4(),
        repetitions: block.reps.min,
        weight,
        done: false,
        plan: createSetPlan(planBlock, index),
      });

      return Array.from(
        { length: Math.max(block.sets + block.optionalSets, blockSets.length) },
        (_, index) => {
          const set = blockSets[index];
          const isExtra = index >= block.sets + block.optionalSets;

          if (!set) return createSet(index);
          if (!canBeRecalculated(set)) return set;
          return isExtra ? null : { ...createSet(index), id: set.id };
        },
      ).filter((it): it is Set => Boolean(it));
    });

    const otherSets = existingSets.filter(
      (it) =>
        !it.plan || (it.done && !plannedBlockIds.includes(it.plan.blockId)),
    );

    return {
      id: existing?.id ?? uuidv4(),
      name: lift.name,
      sets: [...plannedSets, ...otherSets],
    };
  });

  const otherExercises = current
    .filter((it) => !planned.some(({ lift }) => lift.name === it.name))
    .map((it) => ({
      ...it,
      sets: it.sets.filter((set) => !set.plan || set.done),
    }))
    // e.g. the exercise was removed from the plan before it was started
    .filter(
      (it) =>
        it.sets.length ||
        !current.find(({ id }) => id === it.id)?.sets.some((set) => set.plan),
    );

  return [...plannedExercises, ...otherExercises];
};

/** Updates only weights, e.g. after the effort of a set was marked */
export const recalculateWeights = (
  planned: AutoregulatedExercise[],
  current: Exercise[],
): Exercise[] => {
  const blocks = new Map(
    planned.flatMap((it) => it.blocks).map((it) => [it.block.id, it]),
  );

  return current.map((exercise) => ({
    ...exercise,
    sets: exercise.sets.map((set) => {
      const planBlock = set.plan && blocks.get(set.plan.blockId);

      if (!set.plan || !planBlock || !canBeRecalculated(set)) return set;

      return {
        ...set,
        weight: planBlock.weight,
        plan: {
          ...set.plan,
          prescribedKg: planBlock.prescribedKg,
          reason: planBlock.reason,
        },
      };
    }),
  }));
};

/** Copy of the done sets for the events of the plan */
export const createDoneBlocks = (
  planned: AutoregulatedExercise[],
  current: Exercise[],
): DoneBlock[] => {
  const doneSets = current.flatMap((it) => it.sets).filter((it) => it.done);

  return planned.flatMap(({ lift, blocks }) =>
    blocks.flatMap(({ block }) => {
      const sets = doneSets.filter((it) => it.plan?.blockId === block.id);

      if (!sets.length) return [];

      return [
        {
          blockId: block.id,
          liftId: lift.id,
          role: block.role,
          minKg: block.weight?.min ?? null,
          prescribedKg: sets[0].plan?.prescribedKg ?? null,
          sets: sets.map(({ repetitions, weight, effort }) => ({
            repetitions,
            weight,
            effort: effort ?? null,
          })),
        },
      ];
    }),
  );
};
