import { defaultExerciseTypes } from '../../components/ExerciseTypePicker';
import {
  ActiveTraining,
  ExerciseType,
  Program,
  ProgramEvent,
} from '../../model/types';
import { AppContext } from '../../types';
import { effort as effortUtils } from '../../utils';
import { createAiFixPrompt, createAiPrompt } from './createAiPrompt';
import { ProgramScreenController } from './types';

export const controller = (
  serviceLocator: AppContext['serviceLocator'],
): ProgramScreenController => {
  const { getStoreData } = serviceLocator.getStore();
  const { programApi, trainingsApi, notificationsApi, navigationApi } =
    serviceLocator.getAPIs();

  const getData = () => getStoreData(controller.storeDataAccessors);
  const getActiveTraining = (): ActiveTraining | null =>
    getData().activeTraining ?? null;

  const getExerciseNames = () =>
    [
      ...defaultExerciseTypes,
      ...(getData().exerciseTypes as ExerciseType[]),
    ].map((it) => it.label);

  const copy = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notificationsApi.addNotification({
        type: 'info',
        message: successMessage,
      });
    } catch {
      notificationsApi.addNotification({
        type: 'error',
        message: 'Failed to copy',
      });
    }
  };

  const getEventText = (program: Program, event: ProgramEvent): string => {
    if (event.type === 'weekSet') {
      const texts = {
        start: `Started from week ${event.week}`,
        repeat: `Repeat of week ${event.week}`,
        manual: `Moved to week ${event.week}`,
      };
      return texts[event.reason];
    }

    const session = program.weeks
      .flatMap((it) => it.sessions)
      .find((it) => it.id === event.sessionId);
    const state = event.type === 'sessionDone' ? 'done' : 'skipped';

    return `Week ${event.week}, ${session?.name ?? 'deleted session'}: ${state}`;
  };

  return {
    getProgram: () => programApi.get.activeProgram(),
    getStatus: () => programApi.get.currentWeekStatus(),
    isAnyTrainingInProgress: () => Boolean(getActiveTraining()),
    getEventViews: () => {
      const program = programApi.get.activeProgram();

      if (!program) return [];

      return program.events
        .map((event, index) => ({
          key: `${index}-${event.at}`,
          date: trainingsApi.create.datePreview(event.at),
          text: getEventText(program, event),
        }))
        .reverse();
    },
    getExerciseNames,
    getSessionViews: (weekNumber) => {
      const program = programApi.get.activeProgram();
      const status = programApi.get.currentWeekStatus();
      const week = program?.weeks.find((it) => it.number === weekNumber);

      if (!program || !status || !week) return [];

      const isCurrentWeek = status.week === weekNumber;

      return week.sessions.map((session) => {
        const doneBlocks = programApi.get.doneBlocks(session.id);
        const state = programApi.get.sessionState(session.id);

        return {
          session,
          state,
          isCurrentWeek,
          isInProgress:
            getActiveTraining()?.programSession?.sessionId === session.id,
          exercises: programApi.get
            .autoregulatedSession(session.id)
            .map(({ lift, exercise, blocks }) => ({
              lift,
              exercise,
              blocks: blocks.map(({ block, weight }) => ({
                block,
                weight:
                  isCurrentWeek && state === 'todo' && weight ? weight : null,
                doneSets:
                  state === 'done'
                    ? (doneBlocks.find((it) => it.blockId === block.id)?.sets ??
                      [])
                    : [],
              })),
            })),
        };
      });
    },
    getEffortLabel: (rpe) => effortUtils.rpeToEffortLabel(rpe),
    onParse: (json) => programApi.parse(json),
    onImport: ({ program, liftNames, startWeek }) =>
      programApi.importProgram(program, liftNames, startWeek),
    onChangePlan: (change) => programApi.changePlan(change),
    onStart: (sessionId) => {
      const started = programApi.startSession(sessionId);

      if (started) {
        navigationApi.toExercise(started.trainingId, started.exerciseId);
      }
    },
    onSkip: (sessionId) => programApi.skipSession(sessionId),
    onSetWeek: (week) => {
      const isConfirmed = window.confirm(
        `Move to week ${week}? Its sessions will start from scratch, the log stays.`,
      );

      if (isConfirmed) {
        programApi.setWeek(week, 'manual');
      }
    },
    onCopy: () =>
      copy(programApi.get.json(), 'The plan with its log is copied'),
    onCopyAiPrompt: () =>
      copy(
        createAiPrompt(getExerciseNames()),
        'The prompt is copied, paste it into an AI chat',
      ),
    onCopyErrorsForAi: (errors) =>
      copy(
        createAiFixPrompt(errors),
        'The errors are copied, paste them into the AI chat',
      ),
    onArchive: () => {
      const isConfirmed = window.confirm(
        'Remove the plan from Home? Trainings and history stay.',
      );

      if (isConfirmed) {
        programApi.archiveProgram();
      }
    },
    onBack: () => {
      navigationApi.toHome();
    },
  };
};

controller.storeDataAccessors = [
  'programs',
  'activeTraining',
  'exerciseTypes',
] as string[];
