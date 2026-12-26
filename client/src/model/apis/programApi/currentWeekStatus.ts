import {
  CurrentWeekStatus,
  Program,
  ProgramSessionState,
  ProgramWeek,
} from '../../types';
import { findSession, getSessionDoneEvents } from './programUtils';

/**
 * Regular pause between trainings is 3-4 days,
 * so 9 days means that a whole week was missed.
 */
const LONG_BREAK_DAYS = 9;
const DAY_MS = 24 * 60 * 60 * 1000;

const getDaysBetween = (from: Date, to: Date): number => {
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  return Math.max(0, Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS));
};

/** Replays the events of the plan */
const replayEvents = ({ weeks, events }: Program) => {
  const states = new Map<string, ProgramSessionState>();
  const getState = (sessionId: string) => states.get(sessionId) ?? 'todo';
  const isWeekClosed = (week: ProgramWeek) =>
    week.sessions.every((it) => it.optional || getState(it.id) !== 'todo');

  let weekIndex = 0;

  events.forEach((event) => {
    if (event.type === 'weekSet') {
      const index = weeks.findIndex((it) => it.number === event.week);
      if (index === -1) return;

      weekIndex = index;
      // the chosen week and everything after it starts from scratch
      weeks
        .slice(index)
        .forEach((week) => week.sessions.forEach((it) => states.delete(it.id)));
      return;
    }

    states.set(
      event.sessionId,
      event.type === 'sessionDone' ? 'done' : 'skipped',
    );

    while (weekIndex < weeks.length - 1 && isWeekClosed(weeks[weekIndex])) {
      weekIndex += 1;
    }
  });

  return { weekIndex, getState };
};

export const getSessionState = (
  program: Program,
  sessionId: string,
): ProgramSessionState => replayEvents(program).getState(sessionId);

/**
 * The current week is never stored. It's calculated from the events,
 * so it can't differ from what has really happened.
 *
 * It's a week of the plan, not of the calendar: it stays the same
 * until all its mandatory sessions are done or skipped.
 */
export const getCurrentWeekStatus = (
  program: Program,
  now: Date = new Date(),
): CurrentWeekStatus => {
  const { weeks, events } = program;
  const { weekIndex, getState } = replayEvents(program);
  const week = weeks[weekIndex];
  const nextSession =
    week.sessions.find((it) => !it.optional && getState(it.id) === 'todo') ??
    null;

  const lastDoneEvent = getSessionDoneEvents(program)[0] ?? null;
  const lastMandatoryEvent =
    getSessionDoneEvents(program).find(
      (it) => !findSession(program, it.sessionId)?.session.optional,
    ) ?? null;

  // the week was already chosen after the break, no need to ask again
  const isWeekChosenAfterBreak = lastMandatoryEvent
    ? events
        .slice(events.indexOf(lastMandatoryEvent) + 1)
        .some((it) => it.type === 'weekSet')
    : false;
  const isLongBreak = lastMandatoryEvent
    ? getDaysBetween(new Date(lastMandatoryEvent.at), now) >= LONG_BREAK_DAYS
    : false;
  const shouldAskToRepeat = Boolean(
    nextSession && isLongBreak && !isWeekChosenAfterBreak,
  );

  return {
    week: week.number,
    totalWeeks: weeks.length,
    sessions: week.sessions.map((session) => ({
      session,
      state: getState(session.id),
    })),
    nextSession,
    isFinished: !nextSession,
    lastDone: lastDoneEvent
      ? {
          week: lastDoneEvent.week,
          session:
            findSession(program, lastDoneEvent.sessionId)?.session ?? null,
          daysAgo: getDaysBetween(new Date(lastDoneEvent.at), now),
        }
      : null,
    weekToRepeat: shouldAskToRepeat ? lastMandatoryEvent!.week : null,
  };
};
