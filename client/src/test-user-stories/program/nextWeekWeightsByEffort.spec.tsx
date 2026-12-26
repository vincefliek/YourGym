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

  test('weights of the next week depend on the effort', async () => {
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

    // complete the single and both work sets
    const [doneSingleBtn] = await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneSingleBtn));
    const [doneWorkSet1Btn] =
      await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneWorkSet1Btn));
    const [doneWorkSet2Btn] =
      await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(doneWorkSet2Btn));

    // the single was easy, work sets were ok
    const [easySingleBtn] = await driver.waitFor.allByTestId(
      'set-effort-easy-button',
    );
    await act(() => userEvent.click(easySingleBtn));
    const [, okWorkSet1Btn] = await driver.waitFor.allByTestId(
      'set-effort-ok-button',
    );
    await act(() => userEvent.click(okWorkSet1Btn));
    const [, , okWorkSet2Btn] = await driver.waitFor.allByTestId(
      'set-effort-ok-button',
    );
    await act(() => userEvent.click(okWorkSet2Btn));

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

    // start the workout of the 2nd week
    const startNextBtn = await driver.waitFor.byTestId(
      'start-program-session-button',
    );
    await act(() => userEvent.click(startNextBtn));

    // easy -> top of 85–90, ok -> middle of 82.5–85 rounded down
    expect(await getWeights()).toEqual([90, 82.5, 82.5]);

    // effort of the previous workout is not shown
    await expect(driver.waitFor.byTestId('set-effort')).rejects.toThrow();
  });
});
