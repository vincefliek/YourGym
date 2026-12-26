import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
    jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('deleted workout becomes undone in the plan', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // start the workout
    const startBtn = await driver.waitFor.byTestId(
      'start-program-session-button',
    );
    await act(() => userEvent.click(startBtn));
    expect(
      await driver.waitFor.byTestId('existing-exercise-screen'),
    ).toBeInTheDocument();

    // complete the single
    const [doneSetBtn] = await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneSetBtn));

    // go back to training screen
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));
    expect(
      await driver.waitFor.byTestId('existing-training-screen'),
    ).toBeInTheDocument();

    // finish training
    const finishBtn = await driver.waitFor.byTestId('finish-training-button');
    await act(() => userEvent.click(finishBtn));
    expect(await driver.waitFor.byTestId('home-screen')).toBeInTheDocument();
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 2 of 3');

    // delete the completed workout
    const deleteBtn = await driver.waitFor.byTestId(
      'delete-completed-training-button',
    );
    await act(() => userEvent.click(deleteBtn));

    // the plan is back to the 1st week
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 1 of 3');
    await expect(
      driver.waitFor.byTestId('program-card-last'),
    ).rejects.toThrow();
  });
});
