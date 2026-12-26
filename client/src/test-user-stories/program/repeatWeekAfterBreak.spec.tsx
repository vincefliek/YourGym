import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';
import { getTimestampWithTimeZone } from '../../utils';
import { createDoneBlock } from '../../model/apis/programApi/test/createTestProgram';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('training plan', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('repeat the last week after a long break', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    // the only workout was done 12 days ago
    const twelveDaysAgo = getTimestampWithTimeZone(
      new Date(Date.now() - 12 * DAY_MS),
    );
    await driver.create.trainingPlan([
      {
        type: 'sessionDone',
        at: twelveDaysAgo,
        startedAt: twelveDaysAgo,
        week: 1,
        sessionId: 'w1d1',
        blocks: [createDoneBlock(80, ['ok', 'ok'], { blockId: 'w1-work' })],
      },
    ]);

    expect(
      await driver.waitFor.byTestId('program-card-last'),
    ).toHaveTextContent('Last: week 1, Day 1, 12 days ago');

    // it's possible to continue with the next week
    expect(
      await driver.waitFor.byTestId('start-program-session-button'),
    ).toHaveTextContent('Continue: week 2, Day 1');

    // repeat the week
    const repeatBtn = await driver.waitFor.byTestId('repeat-week-button');
    await act(() => userEvent.click(repeatBtn));
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 1 of 3');

    // it's not offered anymore
    await expect(
      driver.waitFor.byTestId('repeat-week-button'),
    ).rejects.toThrow();
  });
});
