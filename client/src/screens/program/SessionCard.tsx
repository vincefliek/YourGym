import React from 'react';

import {
  Badge,
  Button,
  ContextMenu,
  EffortTag,
  ExerciseTypePicker,
  Paper,
} from '../../components';
import { EditIcon } from '../../components/icons';
import { ProgramChangeScope } from '../../model/types';
import { programFormat } from '../../utils';
import { ExerciseEditor } from './ExerciseEditor';
import { ScopeSwitch } from './ScopeSwitch';
import {
  ProgramBlockView,
  ProgramExerciseView,
  ProgramScreenProps,
  ProgramSessionView,
} from './types';

import style from './style.module.scss';

interface Props extends Pick<
  ProgramScreenProps,
  | 'isAnyTrainingInProgress'
  | 'getEffortLabel'
  | 'onChangePlan'
  | 'onStart'
  | 'onSkip'
> {
  view: ProgramSessionView;
}

export const SessionCard: React.FC<Props> = ({
  view,
  isAnyTrainingInProgress,
  getEffortLabel,
  onChangePlan,
  onStart,
  onSkip,
}) => {
  const { session, state, isCurrentWeek, isInProgress, exercises } = view;
  const [editedLiftId, setEditedLiftId] = React.useState<string | null>(null);
  const [isAdding, setIsAdding] = React.useState(false);
  const [addScope, setAddScope] = React.useState<ProgramChangeScope>('session');

  const isDone = state === 'done';
  const canStart = isCurrentWeek && state === 'todo';

  const menuItems = [
    {
      label: 'All weights −5%',
      dataTestId: 'session-minus-percent-button',
      onClick: () =>
        onChangePlan({
          type: 'changeWeight',
          sessionId: session.id,
          liftId: null,
          weightChange: { type: 'percent', value: -5 },
          scope: 'session',
        }),
    },
    {
      label: 'Reset weight changes',
      dataTestId: 'session-reset-weights-button',
      onClick: () =>
        onChangePlan({
          type: 'changeWeight',
          sessionId: session.id,
          liftId: null,
          weightChange: null,
          scope: 'session',
        }),
    },
    {
      label: 'Add exercise',
      dataTestId: 'add-program-exercise-button',
      onClick: () => setIsAdding(true),
    },
    ...(canStart && !isInProgress
      ? [
          {
            label: 'Skip this workout',
            dataTestId: 'skip-session-button',
            onClick: () => onSkip(session.id),
          },
        ]
      : []),
  ];

  const renderBlock = ({ block, weight, doneSets }: ProgramBlockView) => (
    <div key={block.id} data-testid="program-block">
      <div>
        {programFormat.formatBlock(block)}{' '}
        {programFormat.formatEffortTarget(block)}
        {weight !== null && (
          <b className={style.weight} data-testid="program-block-weight">
            {weight} kg
          </b>
        )}
      </div>
      {doneSets.length > 0 && (
        <div className={style.doneSets} data-testid="program-done-sets">
          {doneSets.map((set, index) => (
            <span key={index} className={style.doneSet}>
              {set.repetitions}x{set.weight}kg
              <EffortTag label={getEffortLabel(set.effort)} />
            </span>
          ))}
        </div>
      )}
    </div>
  );

  const renderExercise = ({ lift, exercise, blocks }: ProgramExerciseView) => (
    <li key={lift.id} className={style.exercise} data-testid="program-exercise">
      <div className={style.exerciseHeader}>
        <b>{lift.name}</b>
        {!isDone && (
          <Button
            skin="icon"
            size="medium"
            aria-label={`Edit ${lift.name}`}
            onClick={() =>
              setEditedLiftId((it) => (it === lift.id ? null : lift.id))
            }
            data-testid="edit-program-exercise-button"
          >
            <EditIcon />
          </Button>
        )}
      </div>
      {blocks.map(renderBlock)}
      {exercise.weightChange && !isDone && (
        <div className={style.secondary} data-testid="weight-change">
          {programFormat.formatWeightChange(exercise.weightChange)}
        </div>
      )}
      {exercise.note && <div className={style.secondary}>{exercise.note}</div>}
      {editedLiftId === lift.id && !isDone && (
        <ExerciseEditor
          sessionId={session.id}
          lift={lift}
          exercise={exercise}
          onChangePlan={onChangePlan}
          onClose={() => setEditedLiftId(null)}
        />
      )}
    </li>
  );

  return (
    <Paper withBorder p="sm" shadow="sm" data-testid="program-session">
      <div className={style.sessionHeader}>
        <span className={style.title}>{session.name}</span>
        {(isInProgress || state !== 'todo' || session.optional) && (
          <Badge
            tt="none"
            variant="light"
            color={isDone || isInProgress ? 'green' : 'gray'}
            data-testid="program-session-state"
          >
            {isInProgress
              ? 'in progress'
              : state !== 'todo'
                ? state
                : 'optional'}
          </Badge>
        )}
        <span className={style.spacer} />
        {!isDone && <ContextMenu items={menuItems} />}
      </div>
      <ul className={style.list}>{exercises.map(renderExercise)}</ul>
      {isAdding && !isDone && (
        <div className={style.editor} data-testid="add-exercise">
          <ScopeSwitch scope={addScope} onChange={setAddScope} />
          <ExerciseTypePicker
            initialName=""
            onSelect={(name) => {
              onChangePlan({
                type: 'addExercise',
                sessionId: session.id,
                name,
                scope: addScope,
              });
              setIsAdding(false);
            }}
          />
        </div>
      )}
      {canStart && !isAnyTrainingInProgress && exercises.length > 0 && (
        <Button
          skin="primary"
          font="nunito"
          className={style.startButton}
          onClick={() => onStart(session.id)}
          data-testid="start-session-button"
        >
          Start {session.name}
        </Button>
      )}
    </Paper>
  );
};
