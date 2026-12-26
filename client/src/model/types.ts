import { Validator } from 'jsonschema';
import {
  Router,
  RouterConfiguration,
  RoutePaths,
} from './apis/navigationApi/router';

export type TimestampTZ =
  `${string}-${string}-${string}T${string}:${string}:${string}+${string}:${string}`;

/**
 * Rate of Perceived Exertion, 1..10 (e.g. 8, 8.5, 9).
 * This is how "effort" of a set is stored on every level (UI state, DB).
 */
export type Rpe = number;

/**
 * Human-friendly abstraction on top of `Rpe`,
 * see `utils/effort` for the mapping.
 */
export type EffortLabel = 'easy' | 'ok' | 'hard';

export interface EffortOption {
  label: EffortLabel;
  rpe: Rpe;
}

export interface Set {
  id: string;
  repetitions: number;
  weight: number;
  done: boolean;
  time?: TimestampTZ;
  effort?: Rpe | null;
  /** set only while a workout from a training plan is in progress */
  plan?: SetPlan | null;
}

/** Link between a set in a workout and the block of the training plan */
export interface SetPlan {
  blockId: string;
  /** weight chosen from the plan, before a one-time weight change */
  prescribedKg: number | null;
  /** why this weight, e.g. "last week ok → middle of the range" */
  reason: string;
  /** e.g. the 4th set, "only if the 3rd one was easy" */
  isOptional: boolean;
  /** weight or reps were changed by hand, the app doesn't touch them anymore */
  isEditedByUser: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  // TODO add "type" for exercise
  // type: ExerciseType['value'] | 'unset-type';
  sets: Set[];
  /** @deprecated - calculate on the fly */
  setsPreview?: string;
}

export interface ExerciseType {
  group:
    | 'compound' // several muscle groups work together (e.g. Deadlift)
    | 'miscellaneous' // may be not directly gym related (e.g. Plank, Farmer’s walk)
    | 'chest'
    | 'legs'
    | 'back'
    | 'shoulders'
    | 'biceps'
    | 'triceps'
    | 'abs';
  value: string;
  label: string;
}

export interface Training {
  id: string;
  name: string;
  exercises: Exercise[];
}

export type CompletedSet = Omit<Set, 'done' | 'time' | 'plan'> & {
  /**
   * time stamp with time zone
   * the same as in Postgres DB
   * e.g. '2025-11-17T20:42:52.487+02:00'
   */
  timestamptz: TimestampTZ;
};

export interface CompletedTrainingExcercise extends Omit<
  Exercise,
  'setsPreview' | 'sets'
> {
  sets: CompletedSet[];
}

export type CompletedTraining = Omit<Training, 'exercises'> & {
  exercises: CompletedTrainingExcercise[];
  /**
   * time stamp with time zone
   * the same as in Postgres DB
   * e.g. '2025-11-17T20:42:52.487+02:00'
   */
  timestamptz: TimestampTZ;
  createdInDbAt?: TimestampTZ | undefined;
  updatedInDbAt?: TimestampTZ | undefined;
};

export type ActiveTraining = Pick<
  CompletedTraining,
  'id' | 'name' | 'exercises' | 'timestamptz'
> & {
  templateTrainingId?: string;
  /** set only when the workout was started from a training plan */
  programSession?: ProgramSessionRef | null;
};

/** Training plan: weeks -> sessions -> exercises -> blocks of sets */
export interface Program {
  id: string;
  name: string;
  status: 'active' | 'archived';
  /** session slot (e.g. "day1") -> id of the `Training` filled by the plan */
  templateIds: Record<string, string>;
  lifts: ProgramLift[];
  weeks: ProgramWeek[];
  /** what has really happened, the current week is calculated from it */
  events: ProgramEvent[];
}

export interface ProgramLift {
  id: string;
  /** the same name as in the list of exercises, templates and history */
  name: string;
  stepKg: number;
  /** offer "+step" above the plan when the whole last week was easy */
  allowOverPlan: boolean;
  /** "hard" only in the last set still counts as "ok" */
  hardLastSetOk: boolean;
  /** "hard" top set makes the work sets of the same day lighter by 1 step */
  hardTopLowersWork: boolean;
  /**
   * after this week offer once to lower the lift by 1 step till the end
   * of the plan if it was hard. `null` - nothing to offer (or answered already)
   */
  calibrationWeek: number | null;
}

export interface ProgramWeek {
  number: number;
  sessions: ProgramSession[];
}

export interface ProgramSession {
  id: string;
  /** the same for all weeks, e.g. "day1" */
  slot: string;
  name: string;
  /** optional session doesn't block closing of the week */
  optional: boolean;
  exercises: ProgramExercise[];
}

export interface ProgramExercise {
  liftId: string;
  note: string | null;
  blocks: PlanBlock[];
  /** applied on top of the weight calculated from the plan */
  weightChange: WeightChange | null;
}

export type WeightChange =
  | { type: 'kg'; value: number }
  | { type: 'percent'; value: number }
  // never go above the last lifted weight
  | { type: 'holdLast' };

export type PlanBlockRole = 'top' | 'work' | 'test';

export interface NumberRange {
  min: number;
  max: number;
}

export interface PlanBlock {
  id: string;
  role: PlanBlockRole;
  sets: number;
  /** extra sets on top of `sets` */
  optionalSets: number;
  reps: NumberRange;
  /** `null` - take the weight from the last time */
  weight: NumberRange | null;
  targetRpe: { min: Rpe; max: Rpe };
  capKg: number | null;
  /** top of the range is allowed only after this result */
  topRequires: { blockId: string; weight: number; maxRpe: Rpe } | null;
  restSec: NumberRange | null;
}

export type ProgramEvent = { at: TimestampTZ } & (
  | {
      type: 'sessionDone';
      week: number;
      sessionId: string;
      /** `timestamptz` of the completed training */
      startedAt: TimestampTZ;
      blocks: DoneBlock[];
    }
  | { type: 'sessionSkipped'; week: number; sessionId: string }
  | { type: 'weekSet'; week: number; reason: 'start' | 'repeat' | 'manual' }
);

/** Copy of what was planned and done, so later changes don't affect it */
export interface DoneBlock {
  blockId: string;
  liftId: string;
  role: PlanBlockRole;
  /** bottom of the planned range */
  minKg: number | null;
  /** weight chosen from the plan, before a one-time weight change */
  prescribedKg: number | null;
  sets: Pick<Set, 'repetitions' | 'weight' | 'effort'>[];
}

export interface ProgramSessionRef {
  programId: string;
  week: number;
  sessionId: string;
}

export type ProgramSessionState = 'todo' | 'done' | 'skipped';

export interface CurrentWeekStatus {
  week: number;
  totalWeeks: number;
  sessions: { session: ProgramSession; state: ProgramSessionState }[];
  /** `null` - all mandatory sessions of the plan are closed */
  nextSession: ProgramSession | null;
  isFinished: boolean;
  lastDone: {
    week: number;
    session: ProgramSession | null;
    daysAgo: number;
  } | null;
  /** week to repeat after a long break, `null` - no need to ask */
  weekToRepeat: number | null;
}

export type ProgramChangeScope = 'session' | 'untilEnd';

export type ProgramChange =
  | {
      type: 'editBlocks';
      sessionId: string;
      liftId: string;
      note: string | null;
      blocks: PlanBlock[];
    }
  | {
      type: 'changeWeight';
      sessionId: string;
      /** `null` - all exercises of the session */
      liftId: string | null;
      /** `null` - cancel the change */
      weightChange: WeightChange | null;
      scope: ProgramChangeScope;
    }
  | {
      type: 'removeExercise';
      sessionId: string;
      liftId: string;
      scope: ProgramChangeScope;
    }
  | {
      type: 'replaceExercise';
      sessionId: string;
      liftId: string;
      newName: string;
      scope: ProgramChangeScope;
    }
  | {
      type: 'addExercise';
      sessionId: string;
      name: string;
      scope: ProgramChangeScope;
    }
  | { type: 'renameSession'; sessionId: string; name: string }
  | { type: 'answerCalibration'; liftId: string; isAccepted: boolean };

/** Weight of a block chosen by the autoregulation */
export interface AutoregulatedBlock {
  block: PlanBlock;
  weight: number;
  prescribedKg: number | null;
  reason: string;
  /** offered weight above the plan, `null` - nothing to offer */
  overPlanKg: number | null;
}

export interface AutoregulatedExercise {
  lift: ProgramLift;
  exercise: ProgramExercise;
  blocks: AutoregulatedBlock[];
}

export type ProgramImportResult =
  | { program: Program; errors: null }
  | { program: null; errors: string[] };

export interface Store {
  getStoreData: (publicDataAccessors: string[]) => { [key: string]: any };
  subscribe: (
    subscriber: () => void,
    publicDataAccessors: string[],
  ) => () => void;
  hasServerDataInIndexedDB(): Promise<boolean>;
  hydrateFromIndexedDB(): Promise<void>;
  get trainings(): Training[];
  set trainings(value: Training[]);
  get completedTrainings(): CompletedTraining[];
  set completedTrainings(value: CompletedTraining[]);
  get exerciseTypes(): ExerciseType[];
  set exerciseTypes(value: ExerciseType[]);
  get programs(): Program[];
  set programs(value: Program[]);
  get activeTraining(): ActiveTraining | null;
  set activeTraining(value: ActiveTraining | null);
  get newTraining(): Training | null;
  set newTraining(value: Training | null);
  get newExercise(): Exercise | null;
  set newExercise(value: Exercise | null);
  get auth(): AuthState;
  set auth(data: Partial<AuthState>);
  get sync(): SyncWithServer;
  set sync(data: Partial<SyncWithServer>);
  get notifications(): Notification[];
  set notifications(value: Notification[]);
  get theme(): ThemeMode;
  set theme(value: ThemeMode);
  get uiBlockingLayer(): UiBlockingLayerState;
  set uiBlockingLayer(data: UiBlockingLayerState);
}

export interface UiBlockingLayerState {
  isVisible: boolean;
  message?: string;
}

export type NotificationType = 'error' | 'info' | 'success';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  createdAt: TimestampTZ;
  // optional free-form metadata
  meta?: { [key: string]: any };
}

export interface User {
  id: string;
  email: string;
  name?: string;
  // Add more fields as needed
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
}

export interface SyncWithServer {
  lastSyncAt: TimestampTZ | undefined;
  isLoading: boolean;
  serverHasChanges: boolean;
  error: string | undefined;
}

export interface ApiTools {
  store: Store;
  validator: Validator;
}

export interface AppAPIs {
  navigationApi: NavigationApi;
  trainingsApi: TrainingsApi;
  authApi: AuthApi;
  httpClientAPI: HttpClientAPI;
  trainingsServerApi: TrainingsServerApi;
  syncApi: SyncApi;
  notificationsApi: NotificationsApi;
  themeApi: ThemeApi;
  programApi: ProgramApi;
}

export interface ProgramApi {
  get: {
    activeProgram: () => Program | null;
    currentWeekStatus: () => CurrentWeekStatus | null;
    /** calculated weights of a session */
    autoregulatedSession: (sessionId: string) => AutoregulatedExercise[];
    /** plan of the exercise in the workout that is in progress */
    inProgressExercise: (
      exercise: Exercise,
    ) => (AutoregulatedExercise & { ref: ProgramSessionRef }) | null;
    sessionState: (sessionId: string) => ProgramSessionState;
    /** the latest result of a session */
    doneBlocks: (sessionId: string) => DoneBlock[];
    /** lifts for which "make the rest of the plan lighter" is offered */
    liftsToCalibrate: () => ProgramLift[];
    /** the session to start from the template that is filled by the plan */
    sessionByTemplate: (trainingId: string) => ProgramSession | null;
    /** full copy of the plan with changes and events */
    json: () => string;
  };
  parse: (json: string) => ProgramImportResult;
  importProgram: (
    program: Program,
    /** lift id -> name of the exercise in the app */
    liftNames: Record<string, string>,
    /** `null` - don't change the current week */
    startWeek: number | null,
  ) => void;
  archiveProgram: () => void;
  startSession: (
    sessionId: string,
  ) => { trainingId: string; exerciseId: string } | null;
  completeSession: () => void;
  skipSession: (sessionId: string) => void;
  setWeek: (week: number, reason: 'repeat' | 'manual') => void;
  changePlan: (change: ProgramChange) => void;
  /** recalculate the sets of the workout that are not done yet */
  recalculateSets: () => void;
  /** use the offered weight above the plan for the sets that are not done */
  acceptOverPlan: (blockId: string) => void;
  forgetCompletedTraining: (startedAt: TimestampTZ) => void;
}

export interface NotificationsApi {
  getNotifications: () => Notification[];
  addNotification: (notification: Partial<Notification>) => string;
  removeNotification: (id: string) => void;
}

export type ThemeMode = 'light' | 'dark';

export interface ThemeApi {
  getTheme: () => ThemeMode;
  toggleTheme: () => void;
}

export interface SyncApi {
  hasServerChanges: () => Promise<void>;
  sync: () => Promise<void>;
}

export type ApiFactory<T, D, M extends any[] = any[]> = (
  tools: ApiTools,
  dependencies: D,
  ...args: M
) => T;

export type { RouterConfiguration };

interface NavOptions {
  // template path as in definition, e.g. `/trainings/$training/new`
  goBackTo?: string;
}

export interface NavigationApi {
  __router: Router;
  routes: Record<string, RoutePaths>;
  setRouterConfiguration: (config: RouterConfiguration) => void;
  goBack: (params?: { replace?: boolean }) => void;
  toTrainings: (options?: NavOptions) => Promise<unknown>;
  toHome: (options?: NavOptions) => Promise<unknown>;
  toMenu: (options?: NavOptions) => Promise<unknown>;
  toCreateTraining: (
    newTrainingId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toCreateExercise: (
    trainingId: string,
    exerciseId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toEditNewExercise: (
    trainingId: string,
    exerciseId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toEditExistingExercise: (
    trainingId: string,
    exerciseId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toTraining: (trainingId: string, options?: NavOptions) => Promise<unknown>;
  toExercise: (
    trainingId: string,
    exerciseId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toEditTraining: (
    trainingId: string,
    options?: NavOptions,
  ) => Promise<unknown>;
  toDashboard: (options?: NavOptions) => Promise<unknown>;
  toProgram: (options?: NavOptions) => Promise<unknown>;
  isHomeUrl: (options?: NavOptions) => boolean;
  isTrainingsUrl: () => boolean;
  isMenuUrl: () => boolean;
  isDashboardUrl: () => boolean;
  // live as in URL, e.g. `/trainings/dac07736-f441-4ae8-96a2-ff1a0c9febf7/new`
  getCurrentPath: () => string;
  // template as in definition, e.g. `/trainings/$training/new`
  getCurrentRoutePath: () => string | undefined;
  getPathParams: (route: string) => { [key: string]: string | undefined };
}

export interface TrainingsApi {
  get: {
    exerciseTypes: () => ExerciseType[];
  };
  create: {
    newTraining: () => void;
    newActiveTraining: (trainingId: string) => void;
    newExercise: () => void;
    set: (trainingId: string, exerciseId: string) => void;
    setsPreview: (sets: Set[]) => string;
    datePreview: (timestamptz: TimestampTZ) => string;
    timePreview: (timestamptz: TimestampTZ) => string;
    exerciseType: (exerciseType: Pick<ExerciseType, 'label' | 'group'>) => void;
    duplicatedTraining: (trainingId: string) => void;
    duplicatedExercise: (trainingId: string, exerciseId: string) => void;
  };
  update: {
    newTraining: (input: Partial<Training>) => void;
    newExercise: (input: Partial<Exercise>) => void;
    newActiveTraining: (
      templateTrainingsId: string,
      templateExerciseId: string,
      set: Set,
    ) => void;
    activeTraining: (input: Partial<ActiveTraining>) => void;
    training: (trainingId: string, input: Partial<Training>) => void;
    exercise: (
      trainingId: string,
      exerciseId: string,
      input: Partial<Exercise>,
    ) => void;
    allTrainings: (trainings: Training[]) => void;
    completedTrainings: (trainings: CompletedTraining[]) => void;
    exerciseTypes: (exerciseTypes: ExerciseType[]) => void;
    exercisesOrder: (trainingId: string, exercises: { id: string }[]) => void;
  };
  delete: {
    newTraining: () => void;
    newExercise: () => void;
    training: (id: string) => void;
    completedTraining: (trainingId: string) => Promise<void>;
    exercise: (trainingId: string, exerciseId: string) => void;
    set: (trainingId: string, exerciseId: string, setId: string) => void;
  };
  save: {
    newTraining: () => void;
    newExercise: (trainingId: string) => void;
    newActiveTraining: () => void;
  };
}

// TODO fix any
export interface AuthResponseData {
  session: any;
  user: any;
}

export interface AuthApi {
  signin: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  signout: () => Promise<void>;
  getSession: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

export interface HttpClientAPI {
  get<TResponse>(
    url: string,
    options?: RequestInit & { headers?: Record<string, string> },
  ): Promise<TResponse>;
  post<TResponse, TBody = any>(
    url: string,
    body?: TBody,
    options?: RequestInit & { headers?: Record<string, string> },
  ): Promise<TResponse>;
  put<TResponse, TBody = any>(
    url: string,
    body?: TBody,
    options?: RequestInit & { headers?: Record<string, string> },
  ): Promise<TResponse>;
  patch<TResponse, TBody = any>(
    url: string,
    body?: TBody,
    options?: RequestInit & { headers?: Record<string, string> },
  ): Promise<TResponse>;
  delete<TResponse>(
    url: string,
    options?: RequestInit & { headers?: Record<string, string> },
  ): Promise<TResponse>;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  expires_in: number; // seconds
  expires_at: number; // seconds
}

export interface TokenStorage {
  getToken(): TokenPair | undefined;
  saveToken(tokenPair: TokenPair): void;
  clearToken(): void;
}

export namespace ServerRead {
  export interface sr_CompletedTraining {
    id: string;
    user_id: string;
    name: string;
    created_at: TimestampTZ;
    updated_at: TimestampTZ | null;
    date: TimestampTZ;
    exercises: sr_CompletedExcercise[];
  }

  export interface sr_CompletedExcercise {
    id: string;
    workout_id: string;
    user_id: string;
    name: string;
    created_at: TimestampTZ;
    updated_at: TimestampTZ | null;
    date: TimestampTZ;
    // TODO delete "custom" after "type" migration is completed
    type: 'custom' | string;
    reps: number;
    weight: number;
    effort: Rpe | null;
  }
}

export namespace ServerWrite {
  export interface sw_CompletedTraining {
    tempId: string;
    name: string;
    date: TimestampTZ;
    exercises: sw_CompletedExcercise[];
  }

  export interface sw_CompletedExcercise {
    name: string;
    date: TimestampTZ;
    type: string;
    reps: number;
    weight: number;
    effort: Rpe | null;
  }
}

export interface TrainingsServerApi {
  get: {
    completedTrainings: () => Promise<ServerRead.sr_CompletedTraining[]>;
  };
  create: {
    completedTrainings: (
      data: CompletedTraining[],
    ) => Promise<ServerRead.sr_CompletedTraining[]>;
  };
  mappers: {
    toClientCompletedTrainings: (
      data: ServerRead.sr_CompletedTraining[],
    ) => CompletedTraining[];
  };
  update: {};
  delete: {
    completedTraining: (data: CompletedTraining) => Promise<void>;
  };
}
