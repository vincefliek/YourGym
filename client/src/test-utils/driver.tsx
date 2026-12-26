import {
  createConsecutiveTemplateTraining,
  createFirstTemplateTraining,
  CreateFirstTemplateTrainingConfig,
} from './createTemplateTraining';
import { createTrainingPlan, previewTrainingPlan } from './createTrainingPlan';
import { renderApp, RenderAppResult } from './renderApp';
import {
  waitForByTestId,
  waitForByText,
  waitForAllByTestId,
} from './waitHelpers';

export interface TestDriver {
  render: {
    app: () => Promise<RenderAppResult>;
  };
  create: {
    firstTemplateTraining: (
      config?: CreateFirstTemplateTrainingConfig,
    ) => Promise<void>;
    consecutiveTemplateTraining: () => Promise<void>;
    trainingPlan: typeof createTrainingPlan;
    trainingPlanPreview: typeof previewTrainingPlan;
  };
  waitFor: {
    byTestId: typeof waitForByTestId;
    allByTestId: typeof waitForAllByTestId;
    byText: typeof waitForByText;
  };
}

export const createDriver = (): TestDriver => {
  return {
    render: {
      app: renderApp,
    },
    create: {
      firstTemplateTraining: createFirstTemplateTraining,
      consecutiveTemplateTraining: createConsecutiveTemplateTraining,
      trainingPlan: createTrainingPlan,
      trainingPlanPreview: previewTrainingPlan,
    },
    waitFor: {
      byTestId: waitForByTestId,
      allByTestId: waitForAllByTestId,
      byText: waitForByText,
    },
  };
};
