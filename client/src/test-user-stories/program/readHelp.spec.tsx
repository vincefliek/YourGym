import { act } from 'react';
import { waitForElementToBeRemoved } from '@testing-library/react';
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

  test('open and close an explanation with "?" button', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    const helpBtn = await driver.waitFor.byTestId('help-program-button');

    // open the explanation
    await act(() => userEvent.click(helpBtn));
    const helpText = await driver.waitFor.byTestId('help-text');
    expect(helpText).toHaveTextContent('A plan for several weeks');

    // close it
    await act(() => userEvent.click(helpBtn));
    await waitForElementToBeRemoved(helpText);
  });
});
