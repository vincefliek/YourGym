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

  test('copy errors of a wrong plan to send them to AI', async () => {
    await driver.render.app();

    // the plan has an exercise that is not in the list
    const plan = createTestTrainingPlan();
    plan.weeks[0].sessions[0].exercises[0].liftId = 'squat';
    await driver.create.trainingPlanPreview(JSON.stringify(plan));

    expect(
      await driver.waitFor.byTestId('import-program-errors'),
    ).toHaveTextContent('unknown lift "squat"');

    // copy errors
    const userEvent = userEventBuilder.setup();
    const writeText = jest.spyOn(navigator.clipboard, 'writeText');
    const copyErrorsBtn = await driver.waitFor.byTestId(
      'copy-errors-for-ai-button',
    );
    await act(() => userEvent.click(copyErrorsBtn));

    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('- unknown lift "squat"'),
    );
  });
});
