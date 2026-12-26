import {
  DoneBlock,
  EffortLabel,
  PlanBlock,
  PlanBlockRole,
  Program,
  ProgramEvent,
  ProgramLift,
  TimestampTZ,
} from '../../../types';
import { effort as effortUtils } from '../../../../utils';

export const toTimestamp = (day: number) =>
  `2026-01-${String(day).padStart(2, '0')}T10:00:00.000+00:00` as TimestampTZ;

export const createLift = (lift: Partial<ProgramLift> = {}): ProgramLift => ({
  id: 'deadlift',
  name: 'Deadlift',
  stepKg: 2.5,
  allowOverPlan: true,
  hardLastSetOk: true,
  hardTopLowersWork: false,
  calibrationWeek: null,
  ...lift,
});

export const createBlock = (block: Partial<PlanBlock> = {}): PlanBlock => ({
  id: 'block',
  role: 'work',
  sets: 3,
  optionalSets: 0,
  reps: { min: 5, max: 5 },
  weight: null,
  targetRpe: { min: 8, max: 8 },
  capKg: null,
  topRequires: null,
  restSec: null,
  ...block,
});

/** Every week has day1, day2 (both with one lift) and optional home */
export const createProgram = (
  weeks: PlanBlock[][],
  lift: ProgramLift = createLift(),
  events: ProgramEvent[] = [],
): Program => ({
  id: 'program',
  name: 'Test plan',
  status: 'active',
  templateIds: {},
  lifts: [lift],
  weeks: weeks.map((blocks, index) => {
    const number = index + 1;
    return {
      number,
      sessions: [
        {
          id: `w${number}d1`,
          slot: 'day1',
          name: 'Day 1',
          optional: false,
          exercises: [
            { liftId: lift.id, note: null, blocks, weightChange: null },
          ],
        },
        {
          id: `w${number}home`,
          slot: 'home',
          name: 'Home',
          optional: true,
          exercises: [],
        },
        {
          id: `w${number}d2`,
          slot: 'day2',
          name: 'Day 2',
          optional: false,
          exercises: [],
        },
      ],
    };
  }),
  events,
});

export const createDoneBlock = (
  weight: number,
  efforts: (EffortLabel | null)[],
  {
    role = 'work',
    ...rest
  }: Partial<Omit<DoneBlock, 'role'>> & { role?: PlanBlockRole } = {},
): DoneBlock => ({
  blockId: 'done',
  liftId: 'deadlift',
  role,
  minKg: weight,
  prescribedKg: weight,
  sets: efforts.map((effort) => ({
    repetitions: 5,
    weight,
    effort: effort && effortUtils.effortLabelToRpe(effort),
  })),
  ...rest,
});

export const createDoneEvent = (
  week: number,
  day: number,
  blocks: DoneBlock[] = [],
  slot = 'd1',
): ProgramEvent => ({
  type: 'sessionDone',
  at: toTimestamp(day),
  startedAt: toTimestamp(day),
  week,
  sessionId: `w${week}${slot}`,
  blocks,
});
