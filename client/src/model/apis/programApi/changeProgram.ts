import { v4 as uuidv4 } from 'uuid';

import {
  PlanBlock,
  Program,
  ProgramChange,
  ProgramChangeScope,
  ProgramExercise,
  ProgramLift,
  ProgramSession,
  WeightChange,
} from '../../types';
import { getSessionState } from './currentWeekStatus';
import { findLift, findSession } from './programUtils';

const DEFAULT_BLOCK: Omit<PlanBlock, 'id'> = {
  role: 'work',
  sets: 3,
  optionalSets: 0,
  reps: { min: 8, max: 10 },
  weight: null,
  targetRpe: { min: 8, max: 8 },
  capKg: null,
  topRequires: null,
  restSec: null,
};

/** The session and, for `untilEnd`, the same sessions of the next weeks */
const getSessionIdsToChange = (
  program: Program,
  sessionId: string,
  scope: ProgramChangeScope,
): string[] => {
  const weekIndex = program.weeks.findIndex((week) =>
    week.sessions.some((it) => it.id === sessionId),
  );

  if (weekIndex === -1) return [];

  const { slot } = program.weeks[weekIndex].sessions.find(
    (it) => it.id === sessionId,
  )!;
  const sessionIds =
    scope === 'session'
      ? [sessionId]
      : program.weeks
          .slice(weekIndex)
          .flatMap((week) => week.sessions)
          .filter((it) => it.slot === slot)
          .map((it) => it.id);

  // what is done stays as it was
  return sessionIds.filter((it) => getSessionState(program, it) !== 'done');
};

const updateSessions = (
  program: Program,
  sessionIds: string[],
  update: (session: ProgramSession) => ProgramSession,
): Program => ({
  ...program,
  weeks: program.weeks.map((week) => ({
    ...week,
    sessions: week.sessions.map((it) =>
      sessionIds.includes(it.id) ? update(it) : it,
    ),
  })),
});

const updateExercises =
  (liftId: string | null, update: (it: ProgramExercise) => ProgramExercise) =>
  (session: ProgramSession): ProgramSession => ({
    ...session,
    exercises: session.exercises.map((it) =>
      liftId === null || it.liftId === liftId ? update(it) : it,
    ),
  });

/** The weight chosen by hand is more important than the old limit */
const raiseCap = (block: PlanBlock): PlanBlock => ({
  ...block,
  capKg:
    block.capKg !== null && block.weight
      ? Math.max(block.capKg, block.weight.max)
      : block.capKg,
});

/** Moves the planned range itself, so the next weeks are based on it */
const shiftWeights = (
  exercise: ProgramExercise,
  weightChange: Exclude<WeightChange, { type: 'holdLast' }>,
  stepKg: number,
): ProgramExercise => {
  const shift = (weight: number) =>
    Math.max(
      0,
      weightChange.type === 'kg'
        ? weight + weightChange.value
        : Math.round((weight * (1 + weightChange.value / 100)) / stepKg) *
            stepKg,
    );

  return {
    ...exercise,
    blocks: exercise.blocks.map((block) =>
      raiseCap({
        ...block,
        weight: block.weight && {
          min: shift(block.weight.min),
          max: shift(block.weight.max),
        },
        topRequires: block.topRequires && {
          ...block.topRequires,
          weight: shift(block.topRequires.weight),
        },
      }),
    ),
  };
};

const withLift = (
  program: Program,
  name: string,
): { program: Program; lift: ProgramLift } => {
  const existing = program.lifts.find((it) => it.name === name);

  if (existing) return { program, lift: existing };

  const lift: ProgramLift = {
    id: uuidv4(),
    name,
    stepKg: 2.5,
    allowOverPlan: false,
    hardLastSetOk: false,
    hardTopLowersWork: false,
    calibrationWeek: null,
  };

  return { program: { ...program, lifts: [...program.lifts, lift] }, lift };
};

const changeWeight = (
  program: Program,
  change: Extract<ProgramChange, { type: 'changeWeight' }>,
): Program => {
  const { sessionId, liftId, weightChange, scope } = change;
  const sessionIds = getSessionIdsToChange(program, sessionId, scope);

  if (
    scope === 'session' ||
    !weightChange ||
    weightChange.type === 'holdLast'
  ) {
    return updateSessions(
      program,
      sessionIds,
      updateExercises(liftId, (it) => ({ ...it, weightChange })),
    );
  }

  const changedLiftIds: string[] = [];

  return updateSessions(
    program,
    sessionIds,
    updateExercises(liftId, (exercise) => {
      const isFirst = !changedLiftIds.includes(exercise.liftId);
      changedLiftIds.push(exercise.liftId);

      if (exercise.blocks.every((it) => !it.weight)) {
        // these weights are taken from the last time,
        // so it's enough to change the closest session
        return isFirst ? { ...exercise, weightChange } : exercise;
      }

      return shiftWeights(
        exercise,
        weightChange,
        findLift(program, exercise.liftId)?.stepKg ?? 2.5,
      );
    }),
  );
};

export const changeProgram = (
  program: Program,
  change: ProgramChange,
): Program => {
  switch (change.type) {
    case 'editBlocks':
      return updateSessions(
        program,
        getSessionIdsToChange(program, change.sessionId, 'session'),
        updateExercises(change.liftId, (it) => ({
          ...it,
          note: change.note,
          blocks: change.blocks.map(raiseCap),
        })),
      );

    case 'changeWeight':
      return changeWeight(program, change);

    case 'removeExercise':
      return updateSessions(
        program,
        getSessionIdsToChange(program, change.sessionId, change.scope),
        (session) => ({
          ...session,
          exercises: session.exercises.filter(
            (it) => it.liftId !== change.liftId,
          ),
        }),
      );

    case 'replaceExercise': {
      const { program: updated, lift } = withLift(program, change.newName);

      return updateSessions(
        updated,
        getSessionIdsToChange(program, change.sessionId, change.scope),
        (session) => {
          if (session.exercises.some((it) => it.liftId === lift.id)) {
            return session;
          }

          return updateExercises(change.liftId, (exercise) => ({
            liftId: lift.id,
            note: null,
            weightChange: null,
            // weights of one exercise don't fit another one
            blocks: exercise.blocks.map((block) => ({
              ...block,
              id: uuidv4(),
              weight: null,
              capKg: null,
              topRequires: null,
            })),
          }))(session);
        },
      );
    }

    case 'addExercise': {
      const { program: updated, lift } = withLift(program, change.name);

      return updateSessions(
        updated,
        getSessionIdsToChange(program, change.sessionId, change.scope),
        (session) => {
          if (session.exercises.some((it) => it.liftId === lift.id)) {
            return session;
          }

          return {
            ...session,
            exercises: [
              ...session.exercises,
              {
                liftId: lift.id,
                note: null,
                weightChange: null,
                blocks: [{ ...DEFAULT_BLOCK, id: uuidv4() }],
              },
            ],
          };
        },
      );
    }

    case 'renameSession': {
      const session = findSession(program, change.sessionId)?.session;

      if (!session) return program;

      // the same workout in all weeks, but a special one,
      // e.g. "Test day" in the last week, keeps its own name
      const sessionIds = program.weeks
        .flatMap((week) => week.sessions)
        .filter((it) => it.slot === session.slot && it.name === session.name)
        .map((it) => it.id);

      return updateSessions(program, sessionIds, (it) => ({
        ...it,
        name: change.name,
      }));
    }

    case 'answerCalibration': {
      const lift = findLift(program, change.liftId);

      if (!lift) return program;

      const answered: Program = {
        ...program,
        lifts: program.lifts.map((it) =>
          it.id === lift.id ? { ...it, calibrationWeek: null } : it,
        ),
      };

      if (!change.isAccepted) return answered;

      const sessionIds = program.weeks
        .flatMap((week) => week.sessions)
        .map((it) => it.id)
        .filter((it) => getSessionState(program, it) === 'todo');

      return updateSessions(
        answered,
        sessionIds,
        updateExercises(lift.id, (it) =>
          shiftWeights(it, { type: 'kg', value: -lift.stepKg }, lift.stepKg),
        ),
      );
    }
  }
};
