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

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('warn that a new plan replaces the current one', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));

    // open the import from the menu of the plan
    const [planMenuBtn] = await driver.waitFor.allByTestId(
      'context-menu-trigger',
    );
    await act(() => userEvent.click(planMenuBtn));
    const openImportBtn = await driver.waitFor.byTestId('open-import-button');
    await act(() => userEvent.click(openImportBtn));

    // paste another plan
    const jsonInput = await driver.waitFor.byTestId('import-program-json');
    await act(async () => {
      fireEvent.change(jsonInput, {
        target: {
          value: JSON.stringify({
            ...createTestTrainingPlan(),
            id: 'new-plan',
            name: 'New plan',
          }),
        },
      });
    });
    const previewBtn = await driver.waitFor.byTestId('preview-program-button');
    await act(() => userEvent.click(previewBtn));

    expect(
      await driver.waitFor.byTestId('replace-program-warning'),
    ).toHaveTextContent('It will replace “Test plan”');

    // import it
    const importBtn = await driver.waitFor.byTestId('import-program-button');
    await act(() => userEvent.click(importBtn));

    // go back to the home screen
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));
    expect(await driver.waitFor.byTestId('program-card')).toHaveTextContent(
      'New plan',
    );
  });
});
