import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  const getWeights = async () => {
    const inputs = await driver.waitFor.allByTestId('set-weight-input');
    return inputs.map((it) => Number((it as HTMLInputElement).value));
  };

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('change the number of sets in the plan', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    expect(await driver.waitFor.byTestId('program-screen')).toBeInTheDocument();

    // edit the exercise: 2 singles instead of 1
    const editBtn = await driver.waitFor.byTestId(
      'edit-program-exercise-button',
    );
    await act(() => userEvent.click(editBtn));
    const [setsInput] = await driver.waitFor.allByTestId('edit-sets-input');
    await act(async () => {
      await userEvent.clear(setsInput);
      await userEvent.type(setsInput, '2');
    });
    const saveBtn = await driver.waitFor.byTestId('save-exercise-button');
    await act(() => userEvent.click(saveBtn));

    // start the workout
    const startBtn = await driver.waitFor.byTestId('start-session-button');
    await act(() => userEvent.click(startBtn));

    expect(await getWeights()).toEqual([85, 85, 80, 80, 80]);
  });
});
