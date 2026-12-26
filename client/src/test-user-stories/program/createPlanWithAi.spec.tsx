import { act } from 'react';
import { fireEvent } from '@testing-library/react';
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

  test('copy the prompt for AI and import the answer in its format', async () => {
    const userEvent = userEventBuilder.setup();
    const writeText = jest.spyOn(navigator.clipboard, 'writeText');

    await driver.render.app();

    // go to the import screen
    const addPlanBtn = await driver.waitFor.byTestId('add-program-button');
    await act(() => userEvent.click(addPlanBtn));

    // copy the prompt
    const copyPromptBtn = await driver.waitFor.byTestId(
      'copy-ai-prompt-button',
    );
    await act(() => userEvent.click(copyPromptBtn));
    expect(await driver.waitFor.byText(/The prompt is copied/)).toBeVisible();

    // the prompt has exercises of the app
    const [prompt] = writeText.mock.calls[0];
    expect(prompt).toContain('- Barbell Back Squat');

    // AI answers in the format of the example, with some text around it
    const [, jsonExample] = prompt.split('```json');
    const jsonInput = await driver.waitFor.byTestId('import-program-json');
    await act(async () => {
      fireEvent.change(jsonInput, {
        target: { value: `Here is your plan:\n\`\`\`json${jsonExample}` },
      });
    });
    const previewBtn = await driver.waitFor.byTestId('preview-program-button');
    await act(() => userEvent.click(previewBtn));

    // exercises of the plan are found in the app
    const importBtn = await driver.waitFor.byTestId('import-program-button');
    await act(() => userEvent.click(importBtn));

    // the plan is shown
    const [exercise1, exercise2] =
      await driver.waitFor.allByTestId('program-exercise');
    expect(exercise1).toHaveTextContent('Barbell Bench Press');
    expect(exercise1).toHaveTextContent('1 × 1 × 80–82.5 kg');
    expect(exercise1).toHaveTextContent('3–4 × 5 × 70–75 kg');
    expect(exercise2).toHaveTextContent('Standing Dumbbell Curl');
    expect(exercise2).toHaveTextContent('3 × 10–12 × last weight');

    // it's possible to train by it
    const startBtn = await driver.waitFor.byTestId('start-session-button');
    await act(() => userEvent.click(startBtn));
    expect(
      await driver.waitFor.byTestId('existing-exercise-screen'),
    ).toBeInTheDocument();
  });
});
