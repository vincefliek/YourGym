import { Exercise } from '../../model/types';

export type ExerciseProps = ExerciseStateProps & ExerciseOwnProps;

export type ExerciseStateProps = {
  isSaveDisabledDefault: (data: Exercise) => boolean;
};

export type ExerciseOwnProps = {
  data: Exercise;
  dataTestId?: string;
  onChangeName: (value: string) => void;
  onDeleteSet: (setId: string) => void;
  onChangeRepetitions: (setId: string, value: string) => void;
  onChangeWeight: (setId: string, value: string) => void;
  onAddSet: () => void;
  onDelete: () => void;
  onSave: () => void;
  disabledDelete?: boolean;
  disabledSave?: boolean;
};

export interface Controller {
  isSaveDisabledDefault: (data: Exercise) => boolean;
}
