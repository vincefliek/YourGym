import { v4 as uuidv4 } from 'uuid';

import { getTimestampWithTimeZone } from '../../../utils';
import {
  ActiveTraining,
  ApiFactory,
  AppAPIs,
  CompletedTraining,
  Exercise,
  Program,
  ProgramApi,
  ProgramEvent,
  ProgramImportResult,
  Training,
} from '../../types';
import { autoregulateSession } from './autoregulateSession';
import { changeProgram } from './changeProgram';
import { fillProgramDefaults } from './fillProgramDefaults';
import { getCurrentWeekStatus, getSessionState } from './currentWeekStatus';
import {
  findSession,
  getBlockEffort,
  getMaxWeight,
  getSessionDoneEvents,
} from './programUtils';
import { programSchema, programsSchema } from './schemas';
import {
  createDoneBlocks,
  createSessionExercises,
  recalculateWeights,
} from './sessionExercises';
import { getProgramErrors } from './validateProgram';

const MAX_IMPORT_ERRORS = 5;

/** An answer of AI may have some text around JSON */
const extractJson = (text: string): string =>
  text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);

export const createProgramApi: ApiFactory<
  ProgramApi,
  Pick<AppAPIs, 'trainingsApi'>
> = ({ store, validator }, { trainingsApi }) => {
  validator.addSchema(programSchema);
  validator.addSchema(programsSchema);

  const getData = () =>
    store.getStoreData([
      'programs',
      'trainings',
      'activeTraining',
      'completedTrainings',
    ]);
  const getPrograms = (): Program[] => getData().programs;
  const getTrainings = (): Training[] => getData().trainings;
  const getActiveTraining = (): ActiveTraining | null =>
    getData().activeTraining ?? null;

  const savePrograms = (programs: Program[]) => {
    const { valid, errors } = validator.validate(programs, programsSchema);

    if (!valid && process.env.NODE_ENV !== 'production') {
      console.error('[ERROR_DATA] Validation for Programs failed!', errors);
      throw new Error('Validation for Programs failed!');
    }

    store.programs = programs;
  };

  const getActiveProgram = () =>
    getPrograms().find((it) => it.status === 'active') ?? null;

  const updateActiveProgram = (update: (program: Program) => Program) => {
    savePrograms(
      getPrograms().map((it) => (it.status === 'active' ? update(it) : it)),
    );
  };

  const addEvent = (event: ProgramEvent) => {
    updateActiveProgram((program) => ({
      ...program,
      events: [...program.events, event],
    }));
  };

  const getNow = () => getTimestampWithTimeZone(new Date());

  /** plan session, its workout and its template that are in progress now */
  const getSessionInProgress = () => {
    const program = getActiveProgram();
    const activeTraining = getActiveTraining();
    const ref = activeTraining?.programSession;
    const template = getTrainings().find(
      (it) => it.id === activeTraining?.templateTrainingId,
    );

    if (!program || !activeTraining || !ref || !template) return null;
    if (ref.programId !== program.id) return null;

    return { program, activeTraining, ref, template };
  };

  const getLastWeights = (): Record<string, number> => {
    const completed: CompletedTraining[] = [
      ...getData().completedTrainings,
    ].sort(
      (a, b) =>
        new Date(a.timestamptz).getTime() - new Date(b.timestamptz).getTime(),
    );
    const weights: Record<string, number> = {};

    completed.forEach((training) => {
      training.exercises.forEach((exercise) => {
        const weight = getMaxWeight(exercise.sets);
        if (weight !== null) weights[exercise.name] = weight;
      });
    });

    return weights;
  };

  const getAutoregulatedSession: ProgramApi['get']['autoregulatedSession'] = (
    sessionId,
  ) => {
    const program = getActiveProgram();
    const inProgress = getSessionInProgress();

    if (!program) return [];

    return autoregulateSession(program, sessionId, {
      lastWeights: getLastWeights(),
      inProgressSets:
        inProgress?.ref.sessionId === sessionId
          ? inProgress.template.exercises.flatMap((it) => it.sets)
          : [],
    });
  };

  const updateExercisesInProgress = (exercises: Exercise[]) => {
    const inProgress = getSessionInProgress();

    if (!inProgress) return;

    const { template, activeTraining } = inProgress;

    trainingsApi.update.training(template.id, { exercises });
    // keep `activeTraining` in sync, its exercises are matched by name
    trainingsApi.update.activeTraining({
      exercises: exercises.map(
        ({ name }) =>
          activeTraining.exercises.find((it) => it.name === name) ?? {
            id: uuidv4(),
            name,
            sets: [],
          },
      ),
    });
  };

  const _get: ProgramApi['get'] = {
    activeProgram: getActiveProgram,
    currentWeekStatus: () => {
      const program = getActiveProgram();
      return program ? getCurrentWeekStatus(program) : null;
    },
    autoregulatedSession: getAutoregulatedSession,
    inProgressExercise: (exercise) => {
      const inProgress = getSessionInProgress();

      if (!inProgress) return null;

      const { ref } = inProgress;
      const planned = getAutoregulatedSession(ref.sessionId).find(
        (it) => it.lift.name === exercise.name,
      );

      return planned ? { ...planned, ref } : null;
    },
    sessionState: (sessionId) => {
      const program = getActiveProgram();
      return program ? getSessionState(program, sessionId) : 'todo';
    },
    doneBlocks: (sessionId) => {
      const program = getActiveProgram();
      return program
        ? (getSessionDoneEvents(program).find(
            (it) => it.sessionId === sessionId,
          )?.blocks ?? [])
        : [];
    },
    liftsToCalibrate: () => {
      const program = getActiveProgram();

      if (!program) return [];

      return program.lifts.filter((lift) => {
        if (lift.calibrationWeek === null) return false;

        const blocks = getSessionDoneEvents(program)
          .filter((it) => it.week === lift.calibrationWeek)
          .map((event) => event.blocks.filter((it) => it.liftId === lift.id))
          .find((it) => it.length);

        return blocks?.some((it) => getBlockEffort(it.sets, lift) === 'hard');
      });
    },
    sessionByTemplate: (trainingId) => {
      const program = getActiveProgram();

      if (!program) return null;

      return (
        getCurrentWeekStatus(program).sessions.find(
          ({ session, state }) =>
            state === 'todo' &&
            program.templateIds[session.slot] === trainingId,
        )?.session ?? null
      );
    },
    json: () => JSON.stringify(getActiveProgram(), null, 1),
  };

  const parse = (json: string): ProgramImportResult => {
    if (!json.includes('{')) {
      return {
        program: null,
        errors: ['There is no JSON in this text, only JSON can be imported'],
      };
    }

    let data: unknown;

    try {
      data = fillProgramDefaults(JSON.parse(extractJson(json)));
    } catch {
      return {
        program: null,
        errors: ['This is not a valid JSON, a part of it may be missing'],
      };
    }

    const { valid, errors } = validator.validate(data, programSchema);

    if (!valid) {
      return {
        program: null,
        errors: errors
          .slice(0, MAX_IMPORT_ERRORS)
          .map((it) => it.stack.replace(/^instance/, 'plan')),
      };
    }

    const program = data as Program;
    const programErrors = getProgramErrors(program);

    return programErrors.length
      ? { program: null, errors: programErrors.slice(0, MAX_IMPORT_ERRORS) }
      : { program, errors: null };
  };

  const importProgram: ProgramApi['importProgram'] = (
    program,
    liftNames,
    startWeek,
  ) => {
    const programs = getPrograms();
    const existing = programs.find((it) => it.id === program.id);
    const imported: Program = {
      ...program,
      status: 'active',
      lifts: program.lifts.map((it) => ({
        ...it,
        name: liftNames[it.id] ?? it.name,
      })),
      templateIds: { ...program.templateIds, ...existing?.templateIds },
      // a changed plan comes without events, a saved copy comes with them
      events:
        existing && existing.events.length >= program.events.length
          ? existing.events
          : program.events,
    };

    savePrograms([
      ...programs
        .filter((it) => it.id !== program.id)
        .map((it): Program => ({ ...it, status: 'archived' })),
      imported,
    ]);

    if (startWeek !== null) {
      addEvent({
        type: 'weekSet',
        at: getNow(),
        week: startWeek,
        reason: 'start',
      });
    }

    refillSessionInProgress();
  };

  /** applies changes of the plan to the workout that is in progress */
  const refillSessionInProgress = () => {
    const inProgress = getSessionInProgress();

    if (!inProgress) return;

    updateExercisesInProgress(
      createSessionExercises(
        getAutoregulatedSession(inProgress.ref.sessionId),
        inProgress.template.exercises,
      ),
    );
  };

  const getTemplateName = (sessionName: string) => `${sessionName} (plan)`;

  /** keeps the name in "Trainings" and in the history the same as in the plan */
  const renameTemplate = (sessionId: string, newName: string) => {
    const program = getActiveProgram();
    const session = program && findSession(program, sessionId)?.session;
    const template = getTrainings().find(
      (it) => it.id === (session && program.templateIds[session.slot]),
    );

    // the user may have given it another name
    if (!session || template?.name !== getTemplateName(session.name)) return;

    const name = getTemplateName(newName);

    trainingsApi.update.training(template.id, { name });

    if (getActiveTraining()?.templateTrainingId === template.id) {
      trainingsApi.update.activeTraining({ name });
    }
  };

  /** the plan has its own template for every slot */
  const saveTemplate = (
    program: Program,
    slot: string,
    name: string,
    exercises: Exercise[],
  ): Training => {
    const templateId = program.templateIds[slot];
    const existing = getTrainings().find((it) => it.id === templateId);
    const template: Training = {
      id: existing?.id ?? uuidv4(),
      name: existing?.name ?? getTemplateName(name),
      exercises,
    };

    if (existing) {
      trainingsApi.update.training(template.id, { exercises });
    } else {
      trainingsApi.update.allTrainings([...getTrainings(), template]);
      updateActiveProgram((it) => ({
        ...it,
        templateIds: { ...it.templateIds, [slot]: template.id },
      }));
    }

    return template;
  };

  const startSession: ProgramApi['startSession'] = (sessionId) => {
    const program = getActiveProgram();
    const found = program && findSession(program, sessionId);
    const exercises = createSessionExercises(
      getAutoregulatedSession(sessionId),
    );

    if (!found || !exercises.length || getActiveTraining()) return null;

    const { week, session } = found;
    const template = saveTemplate(
      program,
      session.slot,
      session.name,
      exercises,
    );

    trainingsApi.create.newActiveTraining(template.id);
    trainingsApi.update.activeTraining({
      programSession: { programId: program.id, week, sessionId },
    });

    return { trainingId: template.id, exerciseId: exercises[0].id };
  };

  const completeSession = () => {
    const inProgress = getSessionInProgress();

    if (!inProgress) return;

    const { ref, activeTraining, template } = inProgress;
    const blocks = createDoneBlocks(
      getAutoregulatedSession(ref.sessionId),
      template.exercises,
    );

    // nothing was done, so the session stays in the plan
    if (!blocks.length) return;

    addEvent({
      type: 'sessionDone',
      at: getNow(),
      week: ref.week,
      sessionId: ref.sessionId,
      startedAt: activeTraining.timestamptz,
      blocks,
    });
  };

  const recalculateSets = () => {
    const inProgress = getSessionInProgress();

    if (!inProgress) return;

    updateExercisesInProgress(
      recalculateWeights(
        getAutoregulatedSession(inProgress.ref.sessionId),
        inProgress.template.exercises,
      ),
    );
  };

  const acceptOverPlan = (blockId: string) => {
    const inProgress = getSessionInProgress();
    const offered = inProgress
      ? getAutoregulatedSession(inProgress.ref.sessionId)
          .flatMap((it) => it.blocks)
          .find((it) => it.block.id === blockId)?.overPlanKg
      : null;

    if (!inProgress || !offered) return;

    updateExercisesInProgress(
      inProgress.template.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) =>
          set.plan?.blockId === blockId && !set.done && !set.plan.isEditedByUser
            ? {
                ...set,
                weight: offered,
                plan: { ...set.plan, isEditedByUser: true },
              }
            : set,
        ),
      })),
    );
  };

  return {
    get: _get,
    parse,
    importProgram,
    archiveProgram: () =>
      updateActiveProgram((it) => ({ ...it, status: 'archived' })),
    startSession,
    completeSession,
    skipSession: (sessionId) => {
      const program = getActiveProgram();
      const found = program && findSession(program, sessionId);

      if (!found) return;

      addEvent({
        type: 'sessionSkipped',
        at: getNow(),
        week: found.week,
        sessionId,
      });
    },
    setWeek: (week, reason) =>
      addEvent({ type: 'weekSet', at: getNow(), week, reason }),
    changePlan: (change) => {
      if (change.type === 'renameSession') {
        renameTemplate(change.sessionId, change.name);
      }
      updateActiveProgram((it) => changeProgram(it, change));
      refillSessionInProgress();
    },
    recalculateSets,
    acceptOverPlan,
    forgetCompletedTraining: (startedAt) => {
      const startedAtMs = new Date(startedAt).getTime();

      savePrograms(
        getPrograms().map((program) => ({
          ...program,
          events: program.events.filter(
            (it) =>
              it.type !== 'sessionDone' ||
              // the server returns the same time in another format
              new Date(it.startedAt).getTime() !== startedAtMs,
          ),
        })),
      );
    },
  };
};
