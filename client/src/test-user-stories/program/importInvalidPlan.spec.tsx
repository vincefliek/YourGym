import { act } from 'react';
import { fireEvent } from '@testing-library/react';
import userEventBuilder from '@testing-library/user-event';

import {
  TestDriver,
  createDriver,
  createTestTrainingPlan,
} from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  const pasteAndPreview = async (text: string) => {
    const userEvent = userEventBuilder.setup();
    const jsonInput = await driver.waitFor.byTestId('import-program-json');
    await act(async () => {
      fireEvent.change(jsonInput, { target: { value: text } });
    });
    const previewBtn = await driver.waitFor.byTestId('preview-program-button');
    await act(() => userEvent.click(previewBtn));
  };

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('invalid JSON of a plan is not imported', async () => {
    await driver.render.app();

    // not JSON
    await driver.create.trainingPlanPreview('Week 1: squat 3x5');
    expect(
      await driver.waitFor.byTestId('import-program-errors'),
    ).toHaveTextContent('There is no JSON in this text');

    // broken JSON
    await pasteAndPreview('{ wrong');
    expect(
      await driver.waitFor.byTestId('import-program-errors'),
    ).toHaveTextContent('This is not a valid JSON');

    // valid JSON, but the plan has no weeks
    await pasteAndPreview(
      JSON.stringify({ ...createTestTrainingPlan(), weeks: [] }),
    );
    expect(
      await driver.waitFor.byTestId('import-program-errors'),
    ).toHaveTextContent('weeks');

    // there is nothing to import
    await expect(
      driver.waitFor.byTestId('import-program-button'),
    ).rejects.toThrow();
  });
});
