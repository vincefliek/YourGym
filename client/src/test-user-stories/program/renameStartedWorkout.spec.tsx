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

  test('workout in progress gets the new name from the plan', async () => {
    const userEvent = userEventBuilder.setup();

    const { apis } = await driver.render.app();

    await driver.create.trainingPlan();

    // start the workout
    const startBtn = await driver.waitFor.byTestId(
      'start-program-session-button',
    );
    await act(() => userEvent.click(startBtn));
    expect(
      await driver.waitFor.byTestId('existing-exercise-screen'),
    ).toBeInTheDocument();

    // open the plan
    await act(async () => apis.navigationApi.toProgram());

    // rename the workout, the 1st menu belongs to the plan
    const [, workoutMenuBtn] = await driver.waitFor.allByTestId(
      'context-menu-trigger',
    );
    await act(() => userEvent.click(workoutMenuBtn));
    const renameBtn = await driver.waitFor.byTestId('rename-session-button');
    await act(() => userEvent.click(renameBtn));
    const nameInput = await driver.waitFor.byTestId('session-name-input');
    await act(async () => {
      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, 'Heavy day');
    });
    const saveBtn = await driver.waitFor.byTestId('save-session-name-button');
    await act(() => userEvent.click(saveBtn));

    // go back to the home screen and continue the workout
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));
    const continueBtn = await driver.waitFor.byTestId(
      'continue-program-session-button',
    );
    await act(() => userEvent.click(continueBtn));

    // training screen has the new name
    expect(
      await driver.waitFor.byTestId('existing-training-screen'),
    ).toHaveTextContent('Heavy day (plan)');
  });
});
