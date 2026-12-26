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

  test('change the planned effort of an exercise', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    const [singleTarget] = await driver.waitFor.allByTestId('effort-target');
    expect(singleTarget).toHaveTextContent(/^ok$/);

    // edit the exercise: "ok" -> "ok" and "hard"
    const editBtn = await driver.waitFor.byTestId(
      'edit-program-exercise-button',
    );
    await act(() => userEvent.click(editBtn));
    const [hardBtn] = await driver.waitFor.allByTestId(
      'edit-effort-hard-button',
    );
    await act(() => userEvent.click(hardBtn));
    const saveBtn = await driver.waitFor.byTestId('save-exercise-button');
    await act(() => userEvent.click(saveBtn));

    const [newSingleTarget] = await driver.waitFor.allByTestId('effort-target');
    expect(newSingleTarget).toHaveTextContent('okhard');
  });
});
