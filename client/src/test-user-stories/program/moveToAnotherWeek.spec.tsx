import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';

import { TestDriver, createDriver } from '../../test-utils';

describe('training plan', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
    jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('move to another week of the plan', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    await driver.create.trainingPlan();

    // open the plan
    const openPlanBtn = await driver.waitFor.byTestId('open-program-button');
    await act(() => userEvent.click(openPlanBtn));
    expect(await driver.waitFor.byTestId('program-screen')).toBeInTheDocument();
    expect(
      await driver.waitFor.byTestId('program-week-title'),
    ).toHaveTextContent('Week 1, current');

    // choose the 3rd week
    const week3Btn = await driver.waitFor.byTestId('week-3-button');
    await act(() => userEvent.click(week3Btn));
    const moveBtn = await driver.waitFor.byTestId('set-week-button');
    await act(() => userEvent.click(moveBtn));
    expect(
      await driver.waitFor.byTestId('program-week-title'),
    ).toHaveTextContent('Week 3, current');

    // go back to the home screen
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 3 of 3');
  });
});
