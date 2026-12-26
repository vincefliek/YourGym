import { ExerciseType } from '../../model/types';

export interface ExerciseTypePickerOwnProps {
  initialName: string;
  /** called with the name of the selected or just created exercise */
  onSelect: (name: string) => void;
  onClear?: () => void;
}

export interface ExerciseTypePickerStateProps {
  exerciseTypes: ExerciseType[];
  onCreateNewType: (label: string, group: string) => void;
  getSelectedTypeLabel: (value: string) => string | undefined;
}

export type ExerciseTypePickerProps = ExerciseTypePickerOwnProps &
  ExerciseTypePickerStateProps;

export interface Controller {
  getExerciseTypes: () => ExerciseType[];
  onCreateNewType: (label: string, group: string) => void;
  getSelectedTypeLabel: (value: string) => string | undefined;
}
