import { act } from 'react';
import userEventBuilder from '@testing-library/user-event';
import { TestDriver, createDriver } from '../../test-utils';

describe('in progress training', () => {
  let driver: TestDriver;

  beforeEach(async () => {
    driver = createDriver();
  });

  afterEach(() => {
    jest.resetAllMocks();
    jest.clearAllMocks();
  });

  test('mark effort of a done set and see it in the history', async () => {
    const userEvent = userEventBuilder.setup();

    await driver.render.app();

    // inside of home screen
    expect(await driver.waitFor.byTestId('home-screen')).toBeInTheDocument();

    await driver.create.firstTemplateTraining({
      exercises: [
        {
          sets: [
            { reps: 5, weight: 80 },
            { reps: 5, weight: 85 },
          ],
        },
      ],
    });

    // open the newly created training
    const trainingBox = await driver.waitFor.byText(/New Training/i);
    await act(() => userEvent.click(trainingBox));

    // click start
    const startTrainingButton = await driver.waitFor.byTestId(
      'start-training-button',
    );
    await act(() => userEvent.click(startTrainingButton));

    // inside of existing exercise screen
    expect(
      await driver.waitFor.byTestId('existing-exercise-screen'),
    ).toBeInTheDocument();

    // effort is not offered before the set is done
    await expect(driver.waitFor.byTestId('set-effort')).rejects.toThrow();

    // mark both sets as completed
    const completeSetBtns = await driver.waitFor.allByTestId('done-set-button');
    await act(() => userEvent.click(completeSetBtns[0]));
    await act(() => userEvent.click(completeSetBtns[1]));

    // effort is offered for each done set
    expect((await driver.waitFor.allByTestId('set-effort')).length).toBe(2);

    // 1st set: "ok"
    const [okSet1] = await driver.waitFor.allByTestId('set-effort-ok-button');
    await act(() => userEvent.click(okSet1));

    // 2nd set: "easy" -> tap again to clear -> "hard"
    const [, easySet2] = await driver.waitFor.allByTestId(
      'set-effort-easy-button',
    );
    await act(() => userEvent.click(easySet2));
    expect(easySet2).toHaveAttribute('aria-pressed', 'true');
    await act(() => userEvent.click(easySet2));
    expect(easySet2).toHaveAttribute('aria-pressed', 'false');

    const [, hardSet2] = await driver.waitFor.allByTestId(
      'set-effort-hard-button',
    );
    await act(() => userEvent.click(hardSet2));
    expect(hardSet2).toHaveAttribute('aria-pressed', 'true');

    // go back to training screen
    const backBtn = await driver.waitFor.byTestId('back-button');
    await act(() => userEvent.click(backBtn));

    expect(
      await driver.waitFor.byTestId('existing-training-screen'),
    ).toBeInTheDocument();

    // finish training
    const finishTrainingBtn = await driver.waitFor.byTestId(
      'finish-training-button',
    );
    await act(() => userEvent.click(finishTrainingBtn));

    // inside of home screen
    expect(await driver.waitFor.byTestId('home-screen')).toBeInTheDocument();

    // recent trainings (expanded) show the effort of each set
    const toggleDetailsBtn = await driver.waitFor.byTestId(
      'toggle-completed-training-details-button',
    );
    await act(() => userEvent.click(toggleDetailsBtn));

    const completedEfforts = await driver.waitFor.allByTestId(
      'completed-set-effort',
    );
    expect(completedEfforts.map((it) => it.textContent)).toEqual([
      'ok',
      'hard',
    ]);
    expect(await driver.waitFor.byText(/5x80kg - 5x85kg/)).toBeInTheDocument();

    // navigate to trainings screen
    const navTrainingsBtn = await driver.waitFor.byTestId(
      'nav-trainings-button',
    );
    await act(() => userEvent.click(navTrainingsBtn));

    expect(
      await driver.waitFor.byTestId('trainings-screen'),
    ).toBeInTheDocument();

    // open training in preview mode (not in progress)
    const trainingBox2 = await driver.waitFor.byText(/New Training/i);
    await act(() => userEvent.click(trainingBox2));

    const items = await driver.waitFor.allByTestId('training-exercise-item');
    await act(() => userEvent.click(items[0]));

    expect(
      await driver.waitFor.byTestId('existing-exercise-screen'),
    ).toBeInTheDocument();

    // effort is not shown outside of an in-progress workout
    await expect(driver.waitFor.byTestId('set-effort')).rejects.toThrow();

    // history shows the effort of the previous workout
    const efforts = await driver.waitFor.allByTestId('set-history-effort');
    expect(efforts.map((it) => it.textContent)).toEqual(['ok', 'hard']);
  });
});
