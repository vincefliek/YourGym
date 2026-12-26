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

  test('hard single makes work sets of the same workout lighter', async () => {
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
    expect(await getWeights()).toEqual([85, 80, 80, 80]);

    // complete the single and mark it as hard
    const [doneSetBtn] = await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneSetBtn));
    const hardBtn = await driver.waitFor.byTestId('set-effort-hard-button');
    await act(() => userEvent.click(hardBtn));
    expect(await getWeights()).toEqual([85, 77.5, 77.5, 77.5]);

    // change the effort -> planned weights are back
    const easyBtn = await driver.waitFor.byTestId('set-effort-easy-button');
    await act(() => userEvent.click(easyBtn));
    expect(await getWeights()).toEqual([85, 80, 80, 80]);
  });
});
