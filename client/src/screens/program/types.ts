import {
  CurrentWeekStatus,
  DoneBlock,
  EffortLabel,
  PlanBlock,
  Program,
  ProgramChange,
  ProgramExercise,
  ProgramImportResult,
  ProgramLift,
  ProgramSession,
  ProgramSessionState,
  Rpe,
} from '../../model/types';

export interface ProgramBlockView {
  block: PlanBlock;
  /** calculated weight, `null` - not known yet (it's not the current week) */
  weight: number | null;
  doneSets: DoneBlock['sets'];
}

export interface ProgramExerciseView {
  lift: ProgramLift;
  exercise: ProgramExercise;
  blocks: ProgramBlockView[];
}

export interface ProgramSessionView {
  session: ProgramSession;
  state: ProgramSessionState;
  isCurrentWeek: boolean;
  isInProgress: boolean;
  exercises: ProgramExerciseView[];
}

export interface ProgramEventView {
  key: string;
  date: string;
  text: string;
}

export interface ImportParams {
  program: Program;
  liftNames: Record<string, string>;
  startWeek: number | null;
}

export interface ProgramScreenProps {
  program: Program | null;
  status: CurrentWeekStatus | null;
  isAnyTrainingInProgress: boolean;
  eventViews: ProgramEventView[];
  exerciseNames: string[];
  getSessionViews: (week: number) => ProgramSessionView[];
  getEffortLabel: (rpe: Rpe | null | undefined) => EffortLabel | null;
  onParse: (json: string) => ProgramImportResult;
  onImport: (params: ImportParams) => void;
  onChangePlan: (change: ProgramChange) => void;
  onStart: (sessionId: string) => void;
  onSkip: (sessionId: string) => void;
  onSetWeek: (week: number) => void;
  onCopy: () => Promise<void>;
  onCopyAiPrompt: () => Promise<void>;
  onCopyErrorsForAi: (errors: string[]) => Promise<void>;
  onArchive: () => void;
  onBack: () => void;
}

export interface ProgramScreenController extends Omit<
  ProgramScreenProps,
  | 'program'
  | 'status'
  | 'isAnyTrainingInProgress'
  | 'eventViews'
  | 'exerciseNames'
> {
  getProgram: () => Program | null;
  getStatus: () => CurrentWeekStatus | null;
  isAnyTrainingInProgress: () => boolean;
  getEventViews: () => ProgramEventView[];
  getExerciseNames: () => string[];
}
