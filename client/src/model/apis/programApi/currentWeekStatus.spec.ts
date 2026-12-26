import { ProgramEvent } from '../../types';
import { getCurrentWeekStatus } from './currentWeekStatus';
import {
  createBlock,
  createDoneEvent,
  createProgram,
  toTimestamp,
} from './test/createTestProgram';

const getStatus = (events: ProgramEvent[], day: number) =>
  getCurrentWeekStatus(
    createProgram(
      [1, 2, 3].map((it) => [createBlock({ id: `w${it}` })]),
      undefined,
      events,
    ),
    new Date(toTimestamp(day)),
  );
const skip = (week: number, slot: string, day: number): ProgramEvent => ({
  type: 'sessionSkipped',
  at: toTimestamp(day),
  week,
  sessionId: `w${week}${slot}`,
});
const setWeek = (
  week: number,
  day: number,
  reason: 'repeat' | 'manual' = 'repeat',
): ProgramEvent => ({ type: 'weekSet', at: toTimestamp(day), week, reason });

describe('getCurrentWeekStatus', () => {
  it('starts from the first session', () => {
    const status = getStatus([], 1);

    expect(status).toMatchObject({ week: 1, totalWeeks: 3, lastDone: null });
    expect(status.nextSession?.id).toBe('w1d1');
  });

  it('closes the week without the optional session', () => {
    const status = getStatus(
      [createDoneEvent(1, 1), createDoneEvent(1, 5, [], 'd2')],
      6,
    );

    expect(status.week).toBe(2);
    expect(status.nextSession?.id).toBe('w2d1');
  });

  it('optional session done later does not change the current week', () => {
    const status = getStatus(
      [
        createDoneEvent(1, 1),
        createDoneEvent(1, 5, [], 'd2'),
        createDoneEvent(1, 6, [], 'home'),
      ],
      6,
    );

    expect(status.week).toBe(2);
  });

  it('skipped session closes the week too', () => {
    const status = getStatus([createDoneEvent(1, 1), skip(1, 'd2', 5)], 6);

    expect(status.week).toBe(2);
  });

  it('stays in the same week during a sick leave and offers to repeat it', () => {
    const events = [createDoneEvent(1, 1)];

    expect(getStatus(events, 9).weekToRepeat).toBe(null);
    expect(getStatus(events, 10)).toMatchObject({
      week: 1,
      weekToRepeat: 1,
      lastDone: { week: 1, daysAgo: 9 },
    });
  });

  it('offers to repeat the last trained week, not the next one', () => {
    const status = getStatus(
      [createDoneEvent(1, 1), createDoneEvent(1, 5, [], 'd2')],
      20,
    );

    expect(status).toMatchObject({ week: 2, weekToRepeat: 1 });
  });

  it('repeats the week from scratch and does not ask again', () => {
    const status = getStatus(
      [createDoneEvent(1, 1), createDoneEvent(1, 5, [], 'd2'), setWeek(1, 20)],
      20,
    );

    expect(status).toMatchObject({ week: 1, weekToRepeat: null });
    expect(status.nextSession?.id).toBe('w1d1');
    expect(status.sessions.every((it) => it.state === 'todo')).toBe(true);
  });

  it('jumps to any week', () => {
    expect(getStatus([setWeek(3, 1, 'manual')], 1).week).toBe(3);
  });

  it('is finished after the last mandatory session', () => {
    const status = getStatus(
      [
        setWeek(3, 1, 'manual'),
        createDoneEvent(3, 1),
        createDoneEvent(3, 5, [], 'd2'),
      ],
      30,
    );

    expect(status).toMatchObject({
      week: 3,
      isFinished: true,
      nextSession: null,
      weekToRepeat: null,
    });
  });
});
