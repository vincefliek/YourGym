import React from 'react';
import classnames from 'classnames';

import { connect, programFormat } from '../../utils';
import { Badge, Button, HelpButton, Paper } from '..';
import { controller } from './controller';
import { ProgramCardController, ProgramCardProps } from './types';

import style from './style.module.scss';

const PureProgramCard: React.FC<ProgramCardProps> = ({
  program,
  status,
  sessionIdInProgress,
  isAnyTrainingInProgress,
  liftsToCalibrate,
  onOpenProgram,
  onStart,
  onContinue,
  onRepeatWeek,
  onAnswerCalibration,
}) => {
  if (!program || !status) {
    return (
      <div className={style.noProgram}>
        <Button
          skin="text"
          size="medium"
          font="nunito"
          className={style.addProgram}
          onClick={onOpenProgram}
          data-testid="add-program-button"
        >
          + Add training plan
        </Button>
        <HelpButton title="Training plan" data-testid="help-program-button">
          <p>
            A plan for several weeks. The app shows which workout is next and
            fills in the weights by how hard the last week was.
          </p>
          <p>You can create a plan with any AI chat.</p>
        </HelpButton>
      </div>
    );
  }

  const {
    week,
    totalWeeks,
    sessions,
    nextSession,
    lastDone,
    weekToRepeat,
    isFinished,
  } = status;

  const renderSession = ({ session, state }: (typeof sessions)[number]) => {
    const isNext = session.id === nextSession?.id;
    const isDone = state === 'done';
    const label =
      session.id === sessionIdInProgress
        ? 'in progress'
        : isNext
          ? 'next'
          : state !== 'todo'
            ? state
            : session.optional
              ? 'optional'
              : null;

    return (
      <Badge
        key={session.id}
        variant={isNext ? 'outline' : 'light'}
        color={isDone || isNext ? 'green' : 'gray'}
        tt="none"
        size="lg"
        data-testid="program-card-session"
      >
        {session.name}
        {label && ` · ${label}`}
      </Badge>
    );
  };

  const renderActions = () => {
    if (sessionIdInProgress) {
      return (
        <Button
          skin="primary"
          font="nunito"
          className={style.mainButton}
          onClick={onContinue}
          data-testid="continue-program-session-button"
        >
          Continue workout
        </Button>
      );
    }

    if (isAnyTrainingInProgress) {
      return (
        <div className={style.hint}>
          Finish the current workout to start the next one from the plan
        </div>
      );
    }

    const optionalSession = sessions.find(
      (it) => it.session.optional && it.state === 'todo',
    )?.session;

    return (
      <>
        {weekToRepeat !== null && (
          <>
            <div className={style.hintHeader}>
              <span className={style.hint}>
                It was a long break. Repeating the week is recommended.
              </span>
              <HelpButton
                title="Repeat the week"
                data-testid="help-repeat-button"
              >
                <p>
                  Its workouts start again with the same weights, and with
                  lighter ones where it was hard. The log and history stay.
                </p>
              </HelpButton>
            </div>
            <Button
              skin="primary"
              font="nunito"
              className={style.mainButton}
              onClick={() => onRepeatWeek(weekToRepeat)}
              data-testid="repeat-week-button"
            >
              Repeat week {weekToRepeat}
            </Button>
          </>
        )}
        {nextSession && (
          <Button
            skin={weekToRepeat === null ? 'primary' : 'text'}
            size={weekToRepeat === null ? undefined : 'medium'}
            font="nunito"
            className={style.mainButton}
            onClick={() => onStart(nextSession.id)}
            data-testid="start-program-session-button"
          >
            {weekToRepeat === null
              ? `Start ${nextSession.name}`
              : `Continue: week ${week}, ${nextSession.name}`}
          </Button>
        )}
        {optionalSession && weekToRepeat === null && (
          <Button
            skin="text"
            size="medium"
            font="nunito"
            className={style.mainButton}
            onClick={() => onStart(optionalSession.id)}
            data-testid="start-optional-session-button"
          >
            Start {optionalSession.name}
          </Button>
        )}
      </>
    );
  };

  return (
    <Paper
      shadow="sm"
      p="sm"
      withBorder
      className={style.card}
      data-testid="program-card"
    >
      <div className={style.header}>
        <span className={style.name}>{program.name}</span>
        <Button
          skin="text"
          size="medium"
          font="nunito"
          className={style.openButton}
          onClick={onOpenProgram}
          data-testid="open-program-button"
        >
          Open plan
        </Button>
      </div>
      <div className={style.weekHeader}>
        <span className={style.week} data-testid="program-card-week">
          {isFinished ? 'Plan is finished' : `Week ${week} of ${totalWeeks}`}
        </span>
        <HelpButton title="Weeks of the plan" data-testid="help-week-button">
          <p>
            The next week starts when all workouts of this one are done or
            skipped. Optional workouts don’t count.
          </p>
          <p>
            Weeks have no dates, so after a break the plan waits for you at the
            same place.
          </p>
        </HelpButton>
      </div>
      <div className={style.progress} aria-hidden>
        {program.weeks.map((it) => (
          <span
            key={it.number}
            className={classnames(style.progressItem, {
              [style.closed]: isFinished || it.number < week,
              [style.current]: !isFinished && it.number === week,
            })}
          />
        ))}
      </div>
      <div className={style.sessions}>{sessions.map(renderSession)}</div>
      {lastDone && (
        <div className={style.hint} data-testid="program-card-last">
          Last: week {lastDone.week}
          {lastDone.session && `, ${lastDone.session.name}`},{' '}
          {programFormat.formatDaysAgo(lastDone.daysAgo)}
        </div>
      )}
      {liftsToCalibrate.map((lift) => (
        <div
          key={lift.id}
          className={style.calibration}
          data-testid="calibration-offer"
        >
          <div>
            {lift.name} was hard in week {lift.calibrationWeek}. Make it{' '}
            {lift.stepKg} kg lighter till the end of the plan?
          </div>
          <div className={style.calibrationActions}>
            <Button
              skin="text"
              size="medium"
              font="nunito"
              className={style.openButton}
              onClick={() => onAnswerCalibration(lift.id, true)}
              data-testid="accept-calibration-button"
            >
              −{lift.stepKg} kg
            </Button>
            <Button
              skin="text"
              size="medium"
              font="nunito"
              onClick={() => onAnswerCalibration(lift.id, false)}
              data-testid="reject-calibration-button"
            >
              Keep as is
            </Button>
          </div>
        </div>
      ))}
      <div className={style.actions}>{renderActions()}</div>
    </Paper>
  );
};

export const ProgramCard = connect<ProgramCardController, ProgramCardProps>(
  {
    controller,
  },
  (ctrl) => ({
    program: ctrl.getProgram(),
    status: ctrl.getStatus(),
    sessionIdInProgress: ctrl.getSessionIdInProgress(),
    isAnyTrainingInProgress: ctrl.isAnyTrainingInProgress(),
    liftsToCalibrate: ctrl.getLiftsToCalibrate(),
    onOpenProgram: ctrl.onOpenProgram,
    onStart: ctrl.onStart,
    onContinue: ctrl.onContinue,
    onRepeatWeek: ctrl.onRepeatWeek,
    onAnswerCalibration: ctrl.onAnswerCalibration,
  }),
)(PureProgramCard);
