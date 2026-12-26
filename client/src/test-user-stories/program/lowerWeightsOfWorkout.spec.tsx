import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  const getPlannedWeights = async () => {
    const weights = await driver.waitFor.allByTestId('program-block-weight');
    return weights.map((it) => it.textContent);
  };

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('make all weights of one workout 5% lighter', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    expect(await driver.waitFor.byTestId('program-screen')).toBeInTheDocument();
    expect(await getPlannedWeights()).toEqual(['85 kg', '80 kg']);

    // open the menu of the workout, the 1st menu belongs to the plan
    const [, workoutMenuBtn] = await driver.waitFor.allByTestId(
      'context-menu-trigger',
    );
    await act(() => userEvent.click(workoutMenuBtn));
    const lowerWeightsBtn = await driver.waitFor.byTestId(
      'session-minus-percent-button',
    );
    await act(() => userEvent.click(lowerWeightsBtn));

    expect(await getPlannedWeights()).toEqual(['80 kg', '75 kg']);
  });
});
