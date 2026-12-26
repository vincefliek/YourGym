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

  test('make an exercise heavier till the end of the plan', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    expect(await driver.waitFor.byTestId('program-screen')).toBeInTheDocument();

    // edit the exercise
    const editBtn = await driver.waitFor.byTestId(
      'edit-program-exercise-button',
    );
    await act(() => userEvent.click(editBtn));
    const tillEndBtn = await driver.waitFor.byTestId('scope-untilEnd-button');
    await act(() => userEvent.click(tillEndBtn));
    const plusBtn = await driver.waitFor.byTestId('weight-plus-button');
    await act(() => userEvent.click(plusBtn));

    // the current week is changed
    expect(await getPlannedWeights()).toEqual(['87.5 kg', '82.5 kg']);

    // the next week is changed too
    const week2Btn = await driver.waitFor.byTestId('week-2-button');
    await act(() => userEvent.click(week2Btn));
    const [week2Single] = await driver.waitFor.allByTestId('program-block');
    expect(week2Single).toHaveTextContent('1 × 1 × 87.5–92.5 kg');
  });
});
