import { ActiveTraining } from '../../model/types';
import { AppContext } from '../../types';
import { ProgramCardController } from './types';

export const controller = (
  serviceLocator: AppContext['serviceLocator'],
): ProgramCardController => {
  const { getStoreData } = serviceLocator.getStore();
  const { programApi, navigationApi } = serviceLocator.getAPIs();

  const getActiveTraining = (): ActiveTraining | null =>
    getStoreData(controller.storeDataAccessors).activeTraining ?? null;

  return {
    getProgram: () => programApi.get.activeProgram(),
    getStatus: () => programApi.get.currentWeekStatus(),
    getSessionIdInProgress: () =>
      getActiveTraining()?.programSession?.sessionId ?? null,
    isAnyTrainingInProgress: () => Boolean(getActiveTraining()),
    getLiftsToCalibrate: () => programApi.get.liftsToCalibrate(),
    onOpenProgram: () => {
      navigationApi.toProgram();
    },
    onStart: (sessionId) => {
      const started = programApi.startSession(sessionId);

      if (started) {
        navigationApi.toExercise(started.trainingId, started.exerciseId);
      }
    },
    onContinue: () => {
      const trainingId = getActiveTraining()?.templateTrainingId;

      if (trainingId) {
        navigationApi.toTraining(trainingId);
      }
    },
    onRepeatWeek: (week) => programApi.setWeek(week, 'repeat'),
    onAnswerCalibration: (liftId, isAccepted) =>
      programApi.changePlan({ type: 'answerCalibration', liftId, isAccepted }),
  };
};

controller.storeDataAccessors = ['programs', 'activeTraining'] as string[];
