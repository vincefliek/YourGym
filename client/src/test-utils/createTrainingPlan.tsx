import { act } from 'react';
import { fireEvent } from '@testing-library/react';
import userEventBuilder from '@testing-library/user-event';

import {
  createBlock,
  createLift,
  createProgram,
} from '../model/apis/programApi/test/createTestProgram';
import { Program, ProgramEvent } from '../model/types';
import { waitForByTestId } from './waitHelpers';

/**
 * One workout ("Day 1") with deadlift per week:
 * - week 1: single 85, work sets 2 × 80 and 1 optional
 * - week 2: single 85–90, work sets 2 × 82.5–85
 * - week 3: single 95
 */
export const createTestTrainingPlan = (
  events: ProgramEvent[] = [],
): Program => {
  const single = { role: 'top', sets: 1, reps: { min: 1, max: 1 } } as const;
  const plan = createProgram(
    [
      [
        createBlock({
          ...single,
          id: 'w1-top',
          weight: { min: 85, max: 85 },
        }),
        createBlock({
          id: 'w1-work',
          sets: 2,
          optionalSets: 1,
          weight: { min: 80, max: 80 },
        }),
      ],
      [
        createBlock({
          ...single,
          id: 'w2-top',
          weight: { min: 85, max: 90 },
        }),
        createBlock({
          id: 'w2-work',
          sets: 2,
          weight: { min: 82.5, max: 85 },
        }),
      ],
      [
        createBlock({
          ...single,
          id: 'w3-top',
          weight: { min: 95, max: 95 },
        }),
      ],
    ],
    createLift({ hardTopLowersWork: true }),
    events,
  );

  return {
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      sessions: week.sessions.filter((it) => it.slot === 'day1'),
    })),
  };
};

/** Home -> import screen -> preview of the pasted JSON */
export const previewTrainingPlan = async (json: string) => {
  const userEvent = userEventBuilder.setup();

  // go to the import screen
  const addPlanBtn = await waitForByTestId('add-program-button');
  await act(() => userEvent.click(addPlanBtn));

  // inside of the plan screen with no plan
  expect(await waitForByTestId('program-screen')).toBeInTheDocument();

  // paste JSON
  const jsonInput = await waitForByTestId('import-program-json');
  await act(async () => {
    fireEvent.change(jsonInput, { target: { value: json } });
  });

  const previewBtn = await waitForByTestId('preview-program-button');
  await act(() => userEvent.click(previewBtn));
};

/** Imports the plan and returns to the home screen */
export const createTrainingPlan = async (events?: ProgramEvent[]) => {
  const userEvent = userEventBuilder.setup();

  await previewTrainingPlan(JSON.stringify(createTestTrainingPlan(events)));

  const importBtn = await waitForByTestId('import-program-button');
  await act(() => userEvent.click(importBtn));

  // the plan is shown
  expect(await waitForByTestId('program-week-title')).toBeInTheDocument();

  // go back to the home screen
  const backBtn = await waitForByTestId('back-button');
  await act(() => userEvent.click(backBtn));

  expect(await waitForByTestId('home-screen')).toBeInTheDocument();
};
