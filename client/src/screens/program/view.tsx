import React from 'react';
import classnames from 'classnames';

import {
  Button,
  ContextMenu,
  EffortTag,
  HelpButton,
  Layout,
  Navbar,
} from '../../components';
import { BackArrowIcon } from '../../components/icons';
import { connect } from '../../utils';
import { controller } from './controller';
import { ImportProgram } from './ImportProgram';
import { SessionCard } from './SessionCard';
import {
  ImportParams,
  ProgramScreenController,
  ProgramScreenProps,
} from './types';

import style from './style.module.scss';

const PureProgram: React.FC<ProgramScreenProps> = (props) => {
  const { program, status, eventViews, exerciseNames } = props;
  const [isImporting, setIsImporting] = React.useState(false);
  // `null` - show the current week
  const [selectedWeek, setSelectedWeek] = React.useState<number | null>(null);

  const onImport = (params: ImportParams) => {
    props.onImport(params);
    setIsImporting(false);
    setSelectedWeek(null);
  };

  const renderTopBar = (title: string) => (
    <div className={style.topBar}>
      <Button
        skin="icon"
        size="large"
        aria-label="Back"
        onClick={() =>
          isImporting && program ? setIsImporting(false) : props.onBack()
        }
        data-testid="back-button"
      >
        <BackArrowIcon />
      </Button>
      <span className={style.topBarTitle}>{title}</span>
      {program && !isImporting ? (
        <ContextMenu
          items={[
            {
              label: 'Copy plan',
              dataTestId: 'copy-program-button',
              onClick: props.onCopy,
            },
            {
              label: 'Import plan',
              dataTestId: 'open-import-button',
              onClick: () => setIsImporting(true),
            },
            {
              label: 'Finish using this plan',
              dataTestId: 'archive-program-button',
              onClick: props.onArchive,
            },
          ]}
        />
      ) : (
        <span className={style.topBarSpacer} />
      )}
    </div>
  );

  if (!program || !status || isImporting) {
    return (
      <Layout
        topBar={renderTopBar(program ? 'Import plan' : 'Add plan')}
        bottomBar={<Navbar />}
        dataTestId="program-screen"
      >
        <ImportProgram
          currentProgram={program}
          exerciseNames={exerciseNames}
          onParse={props.onParse}
          onImport={onImport}
          onCopyAiPrompt={props.onCopyAiPrompt}
          onCopyErrorsForAi={props.onCopyErrorsForAi}
        />
      </Layout>
    );
  }

  const week = selectedWeek ?? status.week;

  return (
    <Layout
      topBar={renderTopBar(program.name)}
      bottomBar={<Navbar />}
      dataTestId="program-screen"
    >
      <div className={style.section}>
        <div className={style.chips}>
          {program.weeks.map(({ number }) => (
            <Button
              key={number}
              skin="zero-style"
              className={classnames(style.chip, {
                [style.currentWeek]: number === status.week,
              })}
              aria-pressed={number === week}
              aria-label={`Week ${number}`}
              onClick={() => setSelectedWeek(number)}
              data-testid={`week-${number}-button`}
            >
              {number}
            </Button>
          ))}
        </div>
        <div className={style.weekHeader}>
          <span className={style.title} data-testid="program-week-title">
            Week {week}
            {week === status.week && ', current'}
          </span>
          <HelpButton
            title="How to read the plan"
            data-testid="help-plan-button"
          >
            <p>
              <b>3 × 5 × 80–85 kg</b> <EffortTag label="ok" /> is 3 sets of 5
              reps with a weight from 80 to 85 kg, and the sets should feel ok.
            </p>
            <p>
              The <b className={style.weightExample}>green weight</b> is what
              the app has chosen from this range by the effort of your last
              week.
            </p>
            <p>
              Tap a number above to see another week. The pencil changes an
              exercise.
            </p>
          </HelpButton>
          {week !== status.week && (
            <Button
              skin="text"
              size="medium"
              font="nunito"
              className={style.textButton}
              onClick={() => props.onSetWeek(week)}
              data-testid="set-week-button"
            >
              Move to this week
            </Button>
          )}
        </div>
        {props.getSessionViews(week).map((view) => (
          <SessionCard
            key={view.session.id}
            view={view}
            isAnyTrainingInProgress={props.isAnyTrainingInProgress}
            getEffortLabel={props.getEffortLabel}
            onChangePlan={props.onChangePlan}
            onStart={props.onStart}
            onSkip={props.onSkip}
          />
        ))}
        {eventViews.length > 0 && (
          <>
            <div className={style.title}>Log</div>
            <ul className={style.log} data-testid="program-log">
              {eventViews.map(({ key, date, text }) => (
                <li key={key} data-testid="program-log-item">
                  <span className={style.secondary}>{date}</span> {text}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Layout>
  );
};

export const Program = connect<ProgramScreenController, ProgramScreenProps>(
  {
    controller,
  },
  (ctrl) => ({
    program: ctrl.getProgram(),
    status: ctrl.getStatus(),
    isAnyTrainingInProgress: ctrl.isAnyTrainingInProgress(),
    eventViews: ctrl.getEventViews(),
    exerciseNames: ctrl.getExerciseNames(),
    getSessionViews: ctrl.getSessionViews,
    getEffortLabel: ctrl.getEffortLabel,
    onParse: ctrl.onParse,
    onImport: ctrl.onImport,
    onChangePlan: ctrl.onChangePlan,
    onStart: ctrl.onStart,
    onSkip: ctrl.onSkip,
    onSetWeek: ctrl.onSetWeek,
    onCopy: ctrl.onCopy,
    onCopyAiPrompt: ctrl.onCopyAiPrompt,
    onCopyErrorsForAi: ctrl.onCopyErrorsForAi,
    onArchive: ctrl.onArchive,
    onBack: ctrl.onBack,
  }),
)(PureProgram);
