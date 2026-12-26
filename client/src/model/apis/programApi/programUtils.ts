import { effort as effortUtils } from '../../../utils';
import {
  DoneBlock,
  EffortLabel,
  Program,
  ProgramEvent,
  ProgramLift,
  ProgramSession,
} from '../../types';

export type SessionDoneEvent = Extract<ProgramEvent, { type: 'sessionDone' }>;

const EFFORT_ORDER: Record<EffortLabel, number> = { easy: 0, ok: 1, hard: 2 };

export const findSession = (
  program: Program,
  sessionId: string,
): { week: number; session: ProgramSession } | null => {
  for (const week of program.weeks) {
    const session = week.sessions.find((it) => it.id === sessionId);
    if (session) return { week: week.number, session };
  }
  return null;
};

export const findLift = (
  program: Program,
  liftId: string,
): ProgramLift | null => program.lifts.find((it) => it.id === liftId) ?? null;

/** the most recent result goes first */
export const getSessionDoneEvents = (program: Program): SessionDoneEvent[] =>
  program.events
    .filter((it): it is SessionDoneEvent => it.type === 'sessionDone')
    .reverse();

export const getMaxWeight = (sets: DoneBlock['sets']): number | null =>
  sets.length ? Math.max(...sets.map((it) => it.weight)) : null;

/**
 * Effort of a block is its hardest marked set.
 * Exception: "hard" only in the last of several sets counts as "ok"
 * for the lifts where the plan allows it.
 */
export const getBlockEffort = (
  sets: DoneBlock['sets'],
  lift: ProgramLift,
): EffortLabel | null => {
  const labels = sets.map((it) => effortUtils.rpeToEffortLabel(it.effort));
  const hardest = (items: (EffortLabel | null)[]) =>
    items.reduce<EffortLabel | null>((result, label) => {
      if (!label) return result;
      if (!result) return label;
      return EFFORT_ORDER[label] > EFFORT_ORDER[result] ? label : result;
    }, null);

  const isOnlyLastHard =
    labels.length > 1 &&
    labels[labels.length - 1] === 'hard' &&
    !labels.slice(0, -1).includes('hard');

  if (lift.hardLastSetOk && isOnlyLastHard) return 'ok';

  return hardest(labels);
};
