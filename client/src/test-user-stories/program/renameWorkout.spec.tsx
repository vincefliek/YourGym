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

  test('rename a workout in all weeks of the plan', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));

    // open the menu of the workout, the 1st menu belongs to the plan
    const [, workoutMenuBtn] = await driver.waitFor.allByTestId(
      'context-menu-trigger',
    );
    await act(() => userEvent.click(workoutMenuBtn));
    const renameBtn = await driver.waitFor.byTestId('rename-session-button');
    await act(() => userEvent.click(renameBtn));

    // change the name
    const nameInput = await driver.waitFor.byTestId('session-name-input');
    await act(async () => {
      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, 'Heavy day');
    });
    const saveBtn = await driver.waitFor.byTestId('save-session-name-button');
    await act(() => userEvent.click(saveBtn));

    expect(await driver.waitFor.byTestId('program-session')).toHaveTextContent(
      'Heavy day',
    );

    // the next week has the new name too
    const week2Btn = await driver.waitFor.byTestId('week-2-button');
    await act(() => userEvent.click(week2Btn));
    expect(await driver.waitFor.byTestId('program-session')).toHaveTextContent(
      'Heavy day',
    );

    // and the home screen
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));
    expect(
      await driver.waitFor.byTestId('start-program-session-button'),
    ).toHaveTextContent('Start Heavy day');
  });
});
