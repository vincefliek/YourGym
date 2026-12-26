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

  test('choose an exercise for the one that is not in the app', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    const plan = createTestTrainingPlan();
    await driver.create.trainingPlanPreview(
      JSON.stringify({
        ...plan,
        lifts: [{ ...plan.lifts[0], name: 'Unknown exercise' }],
      }),
    );

    // import is not allowed until the exercise is chosen
    expect(
      await driver.waitFor.byTestId('import-program-button'),
    ).toBeDisabled();

    // choose an existing exercise
    const exerciseInput = await driver.waitFor.byTestId('autocomplete-input');
    await act(async () => {
      await userEvent.clear(exerciseInput);
      await userEvent.type(exerciseInput, 'dead');
    });
    const deadliftOption = await driver.waitFor.byText('Deadlift');
    await act(() => userEvent.click(deadliftOption));

    const importBtn = await driver.waitFor.byTestId('import-program-button');
    await act(() => userEvent.click(importBtn));

    // the plan uses the chosen exercise
    expect(await driver.waitFor.byTestId('program-exercise')).toHaveTextContent(
      'Deadlift',
    );
  });
});
