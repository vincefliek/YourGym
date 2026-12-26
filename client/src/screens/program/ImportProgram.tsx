import React from 'react';

import {
  Button,
  ExerciseTypePicker,
  HelpButton,
  Paper,
} from '../../components';
import { Program, ProgramImportResult } from '../../model/types';
import { ImportParams } from './types';

import style from './style.module.scss';

interface Props {
  /** plan that is active now */
  currentProgram: Program | null;
  exerciseNames: string[];
  onParse: (json: string) => ProgramImportResult;
  onImport: (params: ImportParams) => void;
  onCopyAiPrompt: () => void;
  onCopyErrorsForAi: (errors: string[]) => void;
}

const JSON_PLACEHOLDER = `{
  "name": "My plan",
  "lifts": [ … ],
  "weeks": [ … ]
}`;

export const ImportProgram: React.FC<Props> = ({
  currentProgram,
  exerciseNames,
  onParse,
  onImport,
  onCopyAiPrompt,
  onCopyErrorsForAi,
}) => {
  const [json, setJson] = React.useState('');
  const [program, setProgram] = React.useState<Program | null>(null);
  const [errors, setErrors] = React.useState<string[]>([]);
  const [liftNames, setLiftNames] = React.useState<Record<string, string>>({});
  const [startWeek, setStartWeek] = React.useState(1);

  const isUpdate = Boolean(program) && program?.id === currentProgram?.id;
  const isNew = !isUpdate && !program?.events.length;

  const findExerciseName = (name: string) =>
    exerciseNames.find(
      (it) => it.trim().toLowerCase() === name.trim().toLowerCase(),
    );

  const onPreview = () => {
    const result = onParse(json);

    setErrors(result.errors ?? []);
    setProgram(result.program);

    if (!result.program) return;

    const { id, lifts, weeks } = result.program;
    const names: Record<string, string> = {};

    lifts.forEach((lift) => {
      // the exercise chosen before is more important than the name in JSON
      const chosenName =
        currentProgram?.id === id
          ? currentProgram.lifts.find((it) => it.id === lift.id)?.name
          : undefined;
      const name = chosenName ?? findExerciseName(lift.name);

      if (name) names[lift.id] = name;
    });

    setLiftNames(names);
    setStartWeek(weeks[0].number);
  };

  if (!program) {
    return (
      <div className={style.section} data-testid="import-program">
        <div className={style.header}>
          <span className={style.title}>Create a plan with AI</span>
          <HelpButton title="Plan with AI" data-testid="help-ai-button">
            <p>
              Any AI chat will do: ChatGPT, Claude, Gemini and others. The
              prompt tells it how to ask about your goals and how to write the
              plan for this app.
            </p>
            <p>
              The prompt has only the names of exercises from the app. Your
              workouts and weights are not in it.
            </p>
            <p>You will see the plan before it is added.</p>
          </HelpButton>
        </div>
        <ol className={style.steps}>
          <li>Copy the prompt and paste it into any AI chat.</li>
          <li>Answer its questions and agree on the plan.</li>
          <li>Copy the final answer and paste it here.</li>
        </ol>
        <Button
          skin="primary"
          font="nunito"
          onClick={onCopyAiPrompt}
          data-testid="copy-ai-prompt-button"
        >
          Copy AI prompt
        </Button>
        <label className={style.jsonField}>
          <span>Plan, only in JSON format</span>
          <textarea
            className={style.textarea}
            value={json}
            onChange={(event) => {
              setJson(event.target.value);
              setErrors([]);
            }}
            placeholder={JSON_PLACEHOLDER}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            data-testid="import-program-json"
          />
        </label>
        {errors.length > 0 && (
          <div>
            <ul className={style.errors} data-testid="import-program-errors">
              {errors.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
            <Button
              skin="text"
              size="medium"
              font="nunito"
              className={style.textButton}
              onClick={() => onCopyErrorsForAi(errors)}
              data-testid="copy-errors-for-ai-button"
            >
              Copy errors for AI
            </Button>
          </div>
        )}
        <Button
          skin="primary"
          font="nunito"
          onClick={onPreview}
          disabled={!json.trim()}
          data-testid="preview-program-button"
        >
          Preview
        </Button>
      </div>
    );
  }

  const names = Object.values(liftNames);
  const isEveryLiftLinked = program.lifts.every((it) => liftNames[it.id]);
  const isAnyNameRepeated = names.some((it, i) => names.indexOf(it) !== i);

  return (
    <div className={style.section} data-testid="import-program-preview">
      <div className={style.title}>{program.name}</div>
      <div className={style.secondary}>
        {program.weeks.length} {program.weeks.length === 1 ? 'week' : 'weeks'},{' '}
        {program.weeks[0].sessions.map((it) => it.name).join(', ')}
      </div>
      {isUpdate && (
        <div>The current plan will be updated, its log stays as it is.</div>
      )}
      {!isUpdate && currentProgram && (
        <div data-testid="replace-program-warning">
          It will replace “{currentProgram.name}”. Workouts and history stay. To
          be able to return to the old plan, first save it with “Copy plan”.
        </div>
      )}
      <div className={style.header}>
        <span>Exercises</span>
        <HelpButton title="Exercises" data-testid="help-link-button">
          <p>
            The small text is the name from the plan, the field is the exercise
            in the app. Its history and last weights will be used in the plan.
          </p>
          <p>If there is no such exercise yet, tap the field to add it.</p>
        </HelpButton>
      </div>
      <ul className={style.list}>
        {program.lifts.map((lift) => (
          <li key={lift.id}>
            <Paper withBorder p="sm" data-testid="import-program-lift">
              <div className={style.secondary}>{lift.name}</div>
              <ExerciseTypePicker
                initialName={liftNames[lift.id] ?? lift.name}
                onSelect={(name) =>
                  setLiftNames((it) => ({ ...it, [lift.id]: name }))
                }
                onClear={() =>
                  setLiftNames((it) => {
                    const rest = { ...it };
                    delete rest[lift.id];
                    return rest;
                  })
                }
              />
              {!liftNames[lift.id] && (
                <div className={style.errors} data-testid="new-exercise-hint">
                  Not in the app yet. Tap the field to add it or to choose
                  another one.
                </div>
              )}
            </Paper>
          </li>
        ))}
      </ul>
      {isNew && (
        <>
          <div className={style.header}>
            <span>Start from week</span>
            <HelpButton
              title="Start from week"
              data-testid="help-start-week-button"
            >
              <p>
                Choose 1 for a new plan. Another week is for a plan that you
                have already started without the app.
              </p>
            </HelpButton>
          </div>
          <div className={style.chips}>
            {program.weeks.map(({ number }) => (
              <Button
                key={number}
                skin="zero-style"
                className={style.chip}
                aria-pressed={startWeek === number}
                onClick={() => setStartWeek(number)}
                data-testid={`start-week-${number}-button`}
              >
                {number}
              </Button>
            ))}
          </div>
        </>
      )}
      {!isEveryLiftLinked && (
        <div className={style.errors}>
          Choose an exercise for every item of the plan
        </div>
      )}
      {isAnyNameRepeated && (
        <div className={style.errors}>
          The same exercise is chosen more than once
        </div>
      )}
      <Button
        skin="primary"
        font="nunito"
        onClick={() =>
          onImport({
            program,
            liftNames,
            startWeek: isNew ? startWeek : null,
          })
        }
        disabled={!isEveryLiftLinked || isAnyNameRepeated}
        data-testid="import-program-button"
      >
        {isUpdate ? 'Update plan' : 'Import plan'}
      </Button>
      <Button
        skin="text"
        size="medium"
        font="nunito"
        className={style.textButton}
        onClick={() => setProgram(null)}
      >
        Back to JSON
      </Button>
    </div>
  );
};
