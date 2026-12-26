import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('skip a workout', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    expect(await driver.waitFor.byTestId('program-screen')).toBeInTheDocument();
    expect(
      await driver.waitFor.byTestId('program-week-title'),
    ).toHaveTextContent('Week 1, current');

    // open the menu of the workout, the 1st menu belongs to the plan
    const [, workoutMenuBtn] = await driver.waitFor.allByTestId(
      'context-menu-trigger',
    );
    await act(() => userEvent.click(workoutMenuBtn));
    const skipBtn = await driver.waitFor.byTestId('skip-session-button');
    await act(() => userEvent.click(skipBtn));

    // the week is closed
    expect(
      await driver.waitFor.byTestId('program-week-title'),
    ).toHaveTextContent('Week 2, current');

    // it's written to the log
    const [lastLogItem] = await driver.waitFor.allByTestId('program-log-item');
    expect(lastLogItem).toHaveTextContent('Week 1, Day 1: skipped');
  });
});
