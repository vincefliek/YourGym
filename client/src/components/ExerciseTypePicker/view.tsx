import React from 'react';
import { Modal, Select } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import sortBy from 'lodash/sortBy';

import { Autocomplete } from '../Autocomplete';
import { Button } from '../Button';
import { DoneIcon } from '../icons';
import { ExerciseType } from '../../model/types';
import { connect } from '../../utils';
import { controller } from './controller';
import {
  Controller,
  ExerciseTypePickerOwnProps,
  ExerciseTypePickerProps,
  ExerciseTypePickerStateProps,
} from './types';

const exerciseGroups: ExerciseType['group'][] = sortBy([
  'compound',
  'miscellaneous',
  'chest',
  'legs',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'abs',
]);

const PureExerciseTypePicker: React.FC<ExerciseTypePickerProps> = ({
  initialName,
  exerciseTypes,
  onSelect,
  onClear,
  onCreateNewType,
  getSelectedTypeLabel,
}) => {
  const [opened, modalHandlers] = useDisclosure(false);
  const [createdOptionLabel, setCreatedOptionLabel] = React.useState<
    string | null
  >(null);
  const [createdOptionGroup, setCreatedOptionGroup] = React.useState<
    string | null
  >(null);

  const startCreatingOption = (label: string) => {
    setCreatedOptionLabel(label);
    setCreatedOptionGroup(null);
    modalHandlers.open();
  };

  const finishCreatingOption = () => {
    if (createdOptionLabel && createdOptionGroup) {
      onCreateNewType(createdOptionLabel, createdOptionGroup);
      onSelect(createdOptionLabel);
    }
    modalHandlers.close();
    setCreatedOptionGroup(null);
    setCreatedOptionLabel(null);
  };

  return (
    <>
      <Autocomplete
        initialValue={initialName}
        options={exerciseTypes}
        onSelectOption={(value) => {
          const selectedLabel = getSelectedTypeLabel(value);
          if (selectedLabel) {
            onSelect(selectedLabel);
          }
        }}
        onCreateOption={startCreatingOption}
        onClearSelection={onClear}
      />
      <Modal
        opened={opened}
        onClose={modalHandlers.close}
        // otherwise the list of exercises is opened again
        returnFocus={false}
        overlayProps={{
          backgroundOpacity: 0.55,
          blur: 3,
        }}
      >
        <Select
          label="Choose group for new exercise type"
          placeholder="Pick value"
          data-testid="new-exercise-type-group-select"
          data={exerciseGroups}
          onChange={setCreatedOptionGroup}
        />
        <Button
          skin="icon"
          size="large"
          onClick={finishCreatingOption}
          data-testid="finish-create-exercise-type-button"
          disabled={!createdOptionGroup}
        >
          <DoneIcon />
        </Button>
      </Modal>
    </>
  );
};

export const ExerciseTypePicker = connect<
  Controller,
  ExerciseTypePickerStateProps,
  ExerciseTypePickerOwnProps
>(
  {
    controller,
  },
  (ctrl) => ({
    exerciseTypes: ctrl.getExerciseTypes(),
    onCreateNewType: ctrl.onCreateNewType,
    getSelectedTypeLabel: ctrl.getSelectedTypeLabel,
  }),
)(PureExerciseTypePicker);
