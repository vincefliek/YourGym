import { CurrentWeekStatus, Program, ProgramLift } from '../../model/types';

export interface ProgramCardProps {
  program: Program | null;
  status: CurrentWeekStatus | null;
  /** plan session that is in progress now */
  sessionIdInProgress: string | null;
  isAnyTrainingInProgress: boolean;
  liftsToCalibrate: ProgramLift[];
  onOpenProgram: () => void;
  onStart: (sessionId: string) => void;
  onContinue: () => void;
  onRepeatWeek: (week: number) => void;
  onAnswerCalibration: (liftId: string, isAccepted: boolean) => void;
}

export interface ProgramCardController extends Omit<
  ProgramCardProps,
  | 'program'
  | 'status'
  | 'sessionIdInProgress'
  | 'isAnyTrainingInProgress'
  | 'liftsToCalibrate'
> {
  getProgram: () => Program | null;
  getStatus: () => CurrentWeekStatus | null;
  getSessionIdInProgress: () => string | null;
  isAnyTrainingInProgress: () => boolean;
  getLiftsToCalibrate: () => ProgramLift[];
}
