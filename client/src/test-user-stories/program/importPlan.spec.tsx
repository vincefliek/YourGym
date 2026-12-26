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

  test('import a plan and see it on the home screen', async () => {
    await driver.render.app();

    await driver.create.trainingPlan();
    expect(
      await driver.waitFor.byTestId('program-card-week'),
    ).toHaveTextContent('Week 1 of 3');

    // the 1st workout is offered
    expect(
      await driver.waitFor.byTestId('program-card-session'),
    ).toHaveTextContent('Day 1 · next');
    expect(
      await driver.waitFor.byTestId('start-program-session-button'),
    ).toHaveTextContent('Start Day 1');
  });
});
