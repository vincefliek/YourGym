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

  test('start a workout from the plan and finish it', async () => {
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
    expect(await driver.waitFor.byTestId('exercise-plan')).toHaveTextContent(
      'Week 1, Day 1',
    );

    // sets are filled from the plan: single, 2 work sets, 1 optional
    expect(await getWeights()).toEqual([85, 80, 80, 80]);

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

    // the workout is saved
    expect(await driver.waitFor.byText(/1x85kg/)).toBeInTheDocument();

    // the plan has moved to the next week
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 2 of 3');
    expect(
      await driver.waitFor.byTestId('program-card-last'),
    ).toHaveTextContent('Last: week 1, Day 1, today');
  });
});
