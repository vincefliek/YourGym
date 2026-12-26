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

  test('weight changed by hand is not recalculated', async () => {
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

    // change the weight of the 1st work set
    const [, workSet1Weight] =
      await driver.waitFor.allByTestId('set-weight-input');
    await act(async () => {
      await userEvent.clear(workSet1Weight);
      await userEvent.type(workSet1Weight, '75');
      await userEvent.tab();
    });

    // hard single makes the rest of work sets lighter
    const [doneSetBtn] = await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneSetBtn));
    const hardBtn = await driver.waitFor.byTestId('set-effort-hard-button');
    await act(() => userEvent.click(hardBtn));

    expect(await getWeights()).toEqual([85, 75, 77.5, 77.5]);
  });
});
