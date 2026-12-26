import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import {
  TestDriver,
  createDriver,
  createTestTrainingPlan,
} from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('add an exercise of the plan that is not in the app', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    const plan = createTestTrainingPlan();
    await driver.create.trainingPlanPreview(
      JSON.stringify({
        ...plan,
        lifts: [{ ...plan.lifts[0], name: 'Goblet Squat' }],
      }),
    );

    // import is not allowed until the exercise is added
    expect(
      await driver.waitFor.byTestId('import-program-button'),
    ).toBeDisabled();

    // create it with the name from the plan
    const exerciseInput = await driver.waitFor.byTestId('autocomplete-input');
    await act(() => userEvent.click(exerciseInput));
    const createOption = await driver.waitFor.byTestId(
      'autocomplete-option-create',
    );
    await act(() => userEvent.click(createOption));

    // choose its group
    const groupSelect = await driver.waitFor.byTestId(
      'new-exercise-type-group-select',
    );
    await act(() => userEvent.click(groupSelect));
    const legsOption = await driver.waitFor.byText('legs');
    await act(() => userEvent.click(legsOption));
    const finishBtn = await driver.waitFor.byTestId(
      'finish-create-exercise-type-button',
    );
    await act(() => userEvent.click(finishBtn));

    const importBtn = await driver.waitFor.byTestId('import-program-button');
    await act(() => userEvent.click(importBtn));

    // the plan uses the new exercise
    expect(await driver.waitFor.byTestId('program-exercise')).toHaveTextContent(
      'Goblet Squat',
    );
  });
});
