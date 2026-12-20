import React from 'react';
import classnames from 'classnames';

import {
  Button,
  EffortTag,
  Input,
  Layout,
  NavbarContainer,
} from '../../components';
import {
  DoneIcon,
  BackArrowIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
} from '../../components/icons';
import { connect, requireData } from '../../utils';
import { controller } from './controller';
import {
  Exercise as ExerciseType,
  Set,
  EffortLabel,
  EffortOption,
  Training,
} from '../../model/types';

import style from './style.module.scss';

interface Props {
  training: Training;
  exercise: ExerciseType;
  // TODO fix any
  setsHistory: any[];
  isInProgress: boolean;
  getCurrentExercise: (training: Training, exercise: ExerciseType) => number;
  getTotalExercises: (training: Training) => number;
  onChangeRepetitions: (
    exerciseId: string,
    setId: string,
    value: number,
  ) => void;
  onChangeWeight: (exerciseId: string, setId: string, value: number) => void;
  onDoneSet: (trainingId: string, exerciseId: string, set: Set) => void;
  onResetDoneSet: (trainingId: string, exerciseId: string, set: Set) => void;
  effortOptions: ReadonlyArray<EffortOption>;
  getEffortLabel: (rpe: Set['effort']) => EffortLabel | null;
  onChangeEffort: (exerciseId: string, set: Set, label: EffortLabel) => void;
  onExerciseNext: (training: Training, exercise: ExerciseType) => void;
  onExercisePrev: (training: Training, exercise: ExerciseType) => void;
  onNoData: () => void;
  onBack: () => void;
}

class PureExercise extends React.Component<Props> {
  renderTopBar = () => {
    const { exercise } = this.props;
    return <div className={style.topBar}>{exercise.name}</div>;
  };

  renderBottomBar = () => {
    const {
      training,
      exercise,
      isInProgress,
      getCurrentExercise,
      getTotalExercises,
      onBack,
      onExerciseNext,
      onExercisePrev,
    } = this.props;
    return (
      <NavbarContainer className={style.navbarContainer}>
        <Button
          skin="icon"
          size="large"
          onClick={onBack}
          data-testid="back-button"
        >
          <BackArrowIcon />
        </Button>
        {isInProgress && (
          <div className={style.switch}>
            <Button
              skin="icon"
              size="large"
              onClick={() => onExercisePrev(training, exercise)}
              data-testid="prev-exercise-button"
            >
              <ArrowLeftIcon />
            </Button>
            <div>
              {getCurrentExercise(training, exercise)}/
              {getTotalExercises(training)}
            </div>
            <Button
              skin="icon"
              size="large"
              onClick={() => onExerciseNext(training, exercise)}
              data-testid="next-exercise-button"
            >
              <ArrowRightIcon />
            </Button>
          </div>
        )}
      </NavbarContainer>
    );
  };

  renderEffort = (exercise: ExerciseType, set: Set) => {
    const { effortOptions, getEffortLabel, onChangeEffort } = this.props;
    const selectedLabel = getEffortLabel(set.effort);

    return (
      <div className={style.effort} data-testid="set-effort">
        {effortOptions.map(({ label: effort }) => {
          const isSelected = selectedLabel === effort;
          return (
            <Button
              key={effort}
              skin="zero-style"
              aria-pressed={isSelected}
              className={classnames(style.effortOption, style[effort], {
                [style.selected]: isSelected,
              })}
              onClick={() => onChangeEffort(exercise.id, set, effort)}
              data-testid={`set-effort-${effort}-button`}
            >
              {effort}
            </Button>
          );
        })}
      </div>
    );
  };

  renderSets = () => {
    const {
      training,
      exercise,
      isInProgress,
      onDoneSet,
      onResetDoneSet,
      onChangeRepetitions,
      onChangeWeight,
    } = this.props;

    return (
      <ul className={style.sets}>
        {exercise.sets.map((set) => {
          const isDisabledInput = set.done || !isInProgress;

          return (
            <li key={set.id} className={style.set}>
              <div className={style.setPreview}>
                <div className={style.setRepetitions}>
                  <Input
                    type="number"
                    disabled={isDisabledInput}
                    value={set.repetitions}
                    onBlur={(value) =>
                      onChangeRepetitions(exercise.id, set.id, Number(value))
                    }
                  />
                </div>
                <div>X</div>
                <div className={style.setWeight}>
                  <Input
                    type="number"
                    disabled={isDisabledInput}
                    value={set.weight}
                    onBlur={(value) =>
                      onChangeWeight(exercise.id, set.id, Number(value))
                    }
                  />
                </div>
                <div>kg</div>
                {isInProgress ? (
                  set.done ? (
                    <Button
                      skin="text"
                      size="large"
                      font="indieFlower"
                      onClick={() =>
                        onResetDoneSet(training.id, exercise.id, set)
                      }
                      data-testid="undo-set-button"
                    >
                      done
                    </Button>
                  ) : (
                    <Button
                      skin="icon"
                      size="large"
                      className={style.setDone}
                      onClick={() => onDoneSet(training.id, exercise.id, set)}
                      data-testid="done-set-button"
                    >
                      <DoneIcon />
                    </Button>
                  )
                ) : null}
              </div>
              {isInProgress && set.done && this.renderEffort(exercise, set)}
            </li>
          );
        })}
      </ul>
    );
  };

  renderSetsHistory = () => {
    const { setsHistory, getEffortLabel } = this.props;
    return (
      <div className={style.history}>
        <div className={style.historyUnit}>History</div>
        <ul className={style.setsHistoryBox} data-testid="sets-history-list">
          {setsHistory.map((setsByDate: any) => {
            return (
              <li
                key={setsByDate.date}
                className={style.setsByDate}
                data-testid="set-history-item"
              >
                <ul className={style.sets}>
                  <div className={style.setsDate}>
                    <b>{setsByDate.date}</b>
                  </div>

                  {setsByDate.sets.map((set: any, index: any) => {
                    return (
                      <li key={set.id} className={style.set}>
                        <div className={style.setPreview}>
                          <div className={style.setUnit}>
                            <b>№{index + 1}</b> {set.repetitions}x{set.weight}kg
                            <EffortTag
                              label={getEffortLabel(set.effort)}
                              className={style.historyEffortTag}
                              data-testid="set-history-effort"
                            />
                          </div>
                          <div className={style.setTime}>{set.time}</div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  render() {
    const { exercise, setsHistory } = this.props;

    const areSets = Boolean(exercise.sets.length);
    const areSetsHistory = Boolean(setsHistory.length);

    return (
      <Layout
        topBar={this.renderTopBar()}
        bottomBar={this.renderBottomBar()}
        dataTestId="existing-exercise-screen"
      >
        <div className={style.screen}>
          {areSets && this.renderSets()}
          {areSetsHistory && this.renderSetsHistory()}
        </div>
      </Layout>
    );
  }
}

// TODO - add types for controller
export const Exercise = connect<any, Props>(
  {
    controller,
  },
  (ctrl) => ({
    training: ctrl.getTraining(),
    exercise: ctrl.getExercise(),
    setsHistory: ctrl.getSetsHistory(),
    isInProgress: ctrl.isInProgress(),
    getCurrentExercise: ctrl.getCurrentExerciseIntoNavbar,
    getTotalExercises: ctrl.getTotalExercisesIntoNavbar,
    onChangeRepetitions: ctrl.onChangeRepetitions,
    onChangeWeight: ctrl.onChangeWeight,
    onDoneSet: ctrl.onDoneSet,
    onResetDoneSet: ctrl.onResetDoneSet,
    effortOptions: ctrl.getEffortOptions(),
    getEffortLabel: ctrl.getEffortLabel,
    onChangeEffort: ctrl.onChangeEffort,
    onExerciseNext: ctrl.onExerciseNext,
    onExercisePrev: ctrl.onExercisePrev,
    onNoData: ctrl.onNoData,
    onBack: ctrl.onBack,
  }),
)(
  requireData<Props>((props) => ({
    isData: Boolean(props.exercise),
    onNoData: props.onNoData,
  }))(PureExercise),
);
