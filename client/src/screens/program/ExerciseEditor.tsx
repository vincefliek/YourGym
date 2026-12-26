import React from 'react';

import {
  Button,
  EffortHelp,
  EffortOptions,
  ExerciseTypePicker,
  HelpButton,
  Input,
} from '../../components';
import {
  EffortLabel,
  PlanBlock,
  ProgramChange,
  ProgramChangeScope,
  ProgramExercise,
  ProgramLift,
  WeightChange,
} from '../../model/types';
import { effort as effortUtils, programFormat } from '../../utils';
import { ScopeSwitch } from './ScopeSwitch';

import style from './style.module.scss';

interface Props {
  sessionId: string;
  lift: ProgramLift;
  exercise: ProgramExercise;
  onChangePlan: (change: ProgramChange) => void;
  onClose: () => void;
}

/** values of the inputs, `kgMin` and `kgMax` are empty for "last weight" */
interface BlockDraft {
  sets: string;
  repsMin: string;
  repsMax: string;
  kgMin: string;
  kgMax: string;
  effort: EffortLabel[];
}

const EFFORT_LABELS = effortUtils.EFFORT_OPTIONS.map((it) => it.label);

/** One option or two neighbours can be selected, e.g. "easy" and "ok" */
const toggleEffort = (
  selected: EffortLabel[],
  label: EffortLabel,
): EffortLabel[] => {
  if (selected.includes(label)) {
    return selected.length > 1
      ? selected.filter((it) => it !== label)
      : selected;
  }

  const isNeighbour =
    selected.length === 1 &&
    Math.abs(
      EFFORT_LABELS.indexOf(selected[0]) - EFFORT_LABELS.indexOf(label),
    ) === 1;

  return isNeighbour
    ? EFFORT_LABELS.filter((it) => it === label || selected.includes(it))
    : [label];
};

const toDraft = (block: PlanBlock): BlockDraft => ({
  sets: String(block.sets),
  repsMin: String(block.reps.min),
  repsMax: String(block.reps.max),
  kgMin: block.weight ? String(block.weight.min) : '',
  kgMax: block.weight ? String(block.weight.max) : '',
  effort: programFormat.getEffortTargetLabels(block),
});

const toNumber = (value: string) => Number(value.replace(',', '.'));

/** returns `null` when the values are wrong */
const toBlock = (block: PlanBlock, draft: BlockDraft): PlanBlock | null => {
  const sets = toNumber(draft.sets);
  const reps = { min: toNumber(draft.repsMin), max: toNumber(draft.repsMax) };
  const isLastWeight = !draft.kgMin.trim() && !draft.kgMax.trim();
  const weight = isLastWeight
    ? null
    : {
        min: toNumber(draft.kgMin || draft.kgMax),
        max: toNumber(draft.kgMax || draft.kgMin),
      };
  const [minEffort, maxEffort = minEffort] = draft.effort;
  const isValid =
    [sets, reps.min, reps.max].every((it) => Number.isInteger(it) && it > 0) &&
    reps.min <= reps.max &&
    (!weight || (weight.min >= 0 && weight.min <= weight.max));

  if (!isValid) return null;

  return {
    ...block,
    sets,
    reps,
    weight,
    targetRpe: {
      min: effortUtils.effortLabelToRpe(minEffort),
      max: effortUtils.effortLabelToRpe(maxEffort),
    },
  };
};

export const ExerciseEditor: React.FC<Props> = ({
  sessionId,
  lift,
  exercise,
  onChangePlan,
  onClose,
}) => {
  const [scope, setScope] = React.useState<ProgramChangeScope>('session');
  const [isReplacing, setIsReplacing] = React.useState(false);
  const [note, setNote] = React.useState(exercise.note ?? '');
  const [drafts, setDrafts] = React.useState(exercise.blocks.map(toDraft));
  const [isError, setIsError] = React.useState(false);

  // weights are changed by the buttons too
  const [prevBlocks, setPrevBlocks] = React.useState(exercise.blocks);
  if (prevBlocks !== exercise.blocks) {
    setPrevBlocks(exercise.blocks);
    setDrafts(exercise.blocks.map(toDraft));
  }

  const { weightChange } = exercise;

  const updateDraft = (index: number, update: Partial<BlockDraft>) => {
    setDrafts((items) =>
      items.map((it, i) => (i === index ? { ...it, ...update } : it)),
    );
  };

  const changeWeight = (value: WeightChange | null) => {
    onChangePlan({
      type: 'changeWeight',
      sessionId,
      liftId: lift.id,
      weightChange: value,
      scope,
    });
  };

  const changeKg = (value: number) => {
    const isAlreadyChanged = scope === 'session' && weightChange?.type === 'kg';
    const total = isAlreadyChanged ? weightChange.value + value : value;

    changeWeight(total === 0 ? null : { type: 'kg', value: total });
  };

  const onSave = () => {
    const blocks = exercise.blocks.map((it, i) => toBlock(it, drafts[i]));

    if (blocks.some((it) => !it)) {
      setIsError(true);
      return;
    }

    onChangePlan({
      type: 'editBlocks',
      sessionId,
      liftId: lift.id,
      note: note.trim() || null,
      blocks: blocks as PlanBlock[],
    });
    onClose();
  };

  const renderNumber = (
    index: number,
    field: Exclude<keyof BlockDraft, 'effort'>,
    label: string,
    placeholder?: string,
  ) => (
    <Input
      type="text"
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      className={style.number}
      value={drafts[index][field]}
      onChange={(value) => updateDraft(index, { [field]: value })}
      data-testid={`edit-${field}-input`}
    />
  );

  return (
    <div className={style.editor} data-testid="exercise-editor">
      {exercise.blocks.map((block, index) => (
        <div key={block.id} className={style.editorBlock}>
          <div className={style.secondary}>
            {programFormat.formatBlockName(block)}
          </div>
          <div className={style.editorRow}>
            <span>Sets</span>
            {renderNumber(index, 'sets', 'Sets')}
          </div>
          <div className={style.editorRow}>
            <span>Reps</span>
            {renderNumber(index, 'repsMin', 'Reps from')}
            <span>–</span>
            {renderNumber(index, 'repsMax', 'Reps to')}
          </div>
          <div className={style.editorRow}>
            <span>Kg</span>
            {renderNumber(index, 'kgMin', 'Weight from', 'last')}
            <span>–</span>
            {renderNumber(index, 'kgMax', 'Weight to', 'last')}
            {index === 0 && (
              <HelpButton title="Weight" data-testid="help-weight-button">
                <p>
                  The app chooses from this range by the effort of the last
                  week: easy → top, ok → middle, hard → bottom.
                </p>
                <p>Two equal numbers are a fixed weight.</p>
                <p>Empty fields mean the same weight as last time.</p>
              </HelpButton>
            )}
          </div>
          <div className={style.editorRow}>
            <span>Effort</span>
            <EffortOptions
              selected={drafts[index].effort}
              onSelect={(label) =>
                updateDraft(index, {
                  effort: toggleEffort(drafts[index].effort, label),
                })
              }
              testIdPrefix="edit-effort"
            />
            {index === 0 && (
              <HelpButton title="Effort" data-testid="help-effort-button">
                <p>How hard the sets should be:</p>
                <EffortHelp />
                <p>You can choose one or two of them.</p>
              </HelpButton>
            )}
          </div>
        </div>
      ))}
      <textarea
        className={style.note}
        value={note}
        placeholder="Note"
        onChange={(event) => setNote(event.target.value)}
        data-testid="edit-note"
      />
      {isError && <div className={style.errors}>Check the numbers, please</div>}
      <div className={style.editorActions}>
        <Button
          skin="primary"
          font="nunito"
          onClick={onSave}
          data-testid="save-exercise-button"
        >
          Save
        </Button>
        <Button
          skin="text"
          size="medium"
          font="nunito"
          className={style.textButton}
          onClick={onClose}
        >
          Close
        </Button>
      </div>

      <div className={style.editorBlock}>
        <div className={style.header}>
          <span className={style.secondary}>
            Quick changes, saved right away
          </span>
          <HelpButton
            title="Quick changes"
            data-testid="help-quick-changes-button"
          >
            <p>
              First choose where to change: here or till the end of the plan.
            </p>
            <p>
              <b>−5%</b>: for a bad day.
            </p>
            <p>
              <b>Hold last</b>: not heavier than last time, for example when
              something hurts.
            </p>
            <p>
              <b>Reset</b>: back to the weights of the plan.
            </p>
          </HelpButton>
        </div>
        <ScopeSwitch scope={scope} onChange={setScope} />
        <div className={style.chips}>
          <Button
            skin="zero-style"
            className={style.chip}
            onClick={() => changeWeight({ type: 'percent', value: -5 })}
            data-testid="weight-minus-percent-button"
          >
            −5%
          </Button>
          <Button
            skin="zero-style"
            className={style.chip}
            onClick={() => changeKg(-lift.stepKg)}
            data-testid="weight-minus-button"
          >
            −{lift.stepKg} kg
          </Button>
          <Button
            skin="zero-style"
            className={style.chip}
            onClick={() => changeKg(lift.stepKg)}
            data-testid="weight-plus-button"
          >
            +{lift.stepKg} kg
          </Button>
          <Button
            skin="zero-style"
            className={style.chip}
            aria-pressed={weightChange?.type === 'holdLast'}
            onClick={() => changeWeight({ type: 'holdLast' })}
            data-testid="weight-hold-button"
          >
            Hold last
          </Button>
          {weightChange && (
            <Button
              skin="zero-style"
              className={style.chip}
              onClick={() => changeWeight(null)}
              data-testid="weight-reset-button"
            >
              Reset
            </Button>
          )}
        </div>
        <div className={style.chips}>
          <Button
            skin="zero-style"
            className={style.chip}
            aria-pressed={isReplacing}
            onClick={() => setIsReplacing((it) => !it)}
            data-testid="replace-exercise-button"
          >
            Replace
          </Button>
          <Button
            skin="zero-style"
            className={style.chip}
            onClick={() =>
              onChangePlan({
                type: 'removeExercise',
                sessionId,
                liftId: lift.id,
                scope,
              })
            }
            data-testid="remove-exercise-button"
          >
            Remove
          </Button>
        </div>
        {isReplacing && (
          <ExerciseTypePicker
            initialName=""
            onSelect={(newName) =>
              onChangePlan({
                type: 'replaceExercise',
                sessionId,
                liftId: lift.id,
                newName,
                scope,
              })
            }
          />
        )}
      </div>
    </div>
  );
};
