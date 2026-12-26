import React from 'react';
import classnames from 'classnames';

import {
  Button,
  Input,
  Layout,
  NavbarContainer,
  ExerciseTypePicker,
} from '../../components';
import { DeleteIcon, DoneIcon } from '../../components/icons';
import { connect } from '../../utils';
import { controller } from './controller';
import { CSSTransition, TransitionGroup } from 'react-transition-group';
import {
  ExerciseProps,
  ExerciseStateProps,
  ExerciseOwnProps,
  Controller,
} from './types';

import style from './style.module.scss';

const PureExercise: React.FC<ExerciseProps> = (props) => {
  const {
    data,
    dataTestId,
    disabledDelete,
    disabledSave,
    onAddSet,
    onChangeName,
    onDelete,
    onSave,
    onDeleteSet,
    onChangeRepetitions,
    onChangeWeight,
    isSaveDisabledDefault,
  } = props;

  const renderTopBar = () => {
    return (
      <div className={style.topBar}>
        <ExerciseTypePicker
          initialName={data.name}
          onSelect={onChangeName}
          onClear={() => onChangeName('')}
        />
      </div>
    );
  };

  const renderBottomBar = () => {
    return (
      <NavbarContainer className={style.navbarContainer}>
        <Button
          skin="icon"
          size="large"
          onClick={onDelete}
          data-testid="exercise-delete-button"
          disabled={disabledDelete}
        >
          <DeleteIcon />
        </Button>
        <Button
          skin="icon"
          size="large"
          onClick={onSave}
          data-testid="exercise-save-button"
          disabled={disabledSave ?? isSaveDisabledDefault(data)}
        >
          <DoneIcon />
        </Button>
      </NavbarContainer>
    );
  };

  const renderSets = () => {
    return (
      <TransitionGroup
        component={'ul'}
        className={style.sets}
        data-testid="sets-list"
      >
        {data.sets.map((set, index) => {
          return (
            <CSSTransition
              key={set.id}
              timeout={250}
              classNames={{
                enter: style.setEnter,
                enterActive: style.setActiveEnter,
                exit: style.setExit,
                exitActive: style.setActiveExit,
              }}
            >
              <li className={style.set} data-testid="set-item">
                <Button
                  skin="icon"
                  size="medium"
                  className={style.setDelete}
                  onClick={() => onDeleteSet(set.id)}
                  data-testid="delete-set-button"
                >
                  <DeleteIcon />
                </Button>
                <div className={style.setName}>Set {index + 1}</div>
                <div className={style.setRepetitions}>
                  <Input
                    type="number"
                    value={set.repetitions}
                    onBlur={(value) => onChangeRepetitions(set.id, value)}
                    onChange={() => {}}
                    className={style.input}
                    data-testid="set-repetitions-input"
                  />
                </div>
                <div>X</div>
                <div className={style.setWeight}>
                  <Input
                    type="number"
                    value={set.weight}
                    onBlur={(value) => onChangeWeight(set.id, value)}
                    onChange={() => {}}
                    className={style.input}
                    data-testid="set-weight-input"
                  />
                </div>
                <div className={style.weightUnit}>kg</div>
              </li>
            </CSSTransition>
          );
        })}
      </TransitionGroup>
    );
  };

  const areSets = Boolean(data.sets.length);

  return (
    <Layout
      dataTestId={dataTestId}
      topBar={renderTopBar()}
      bottomBar={renderBottomBar()}
    >
      <div
        className={classnames(style.screen, {
          [style.screenNoData]: !areSets,
        })}
      >
        {renderSets()}
        <Button
          skin="primary"
          font="nunito"
          className={style.button}
          onClick={onAddSet}
          data-testid="add-set-button"
        >
          Add set
        </Button>
      </div>
    </Layout>
  );
};

export const Exercise = connect<
  Controller,
  ExerciseStateProps,
  ExerciseOwnProps
>(
  {
    controller,
  },
  (ctrl) => ({
    isSaveDisabledDefault: ctrl.isSaveDisabledDefault,
  }),
)(PureExercise);
