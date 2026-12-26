import { Program } from '../../types';

const findDuplicates = (items: (string | number)[]) =>
  Array.from(new Set(items.filter((it, index) => items.indexOf(it) !== index)));

/** Checks what JSON schema can't: ids, links between parts and ranges */
export const getProgramErrors = (program: Program): string[] => {
  const errors: string[] = [];
  const liftIds = program.lifts.map((it) => it.id);
  const sessions = program.weeks.flatMap((it) => it.sessions);
  const exercises = sessions.flatMap((it) => it.exercises);
  const blocks = exercises.flatMap((it) => it.blocks);
  const blockIds = blocks.map((it) => it.id);

  const uniqueIds: [string, (string | number)[]][] = [
    ['lift id', liftIds],
    ['lift name', program.lifts.map((it) => it.name)],
    ['week number', program.weeks.map((it) => it.number)],
    ['session id', sessions.map((it) => it.id)],
    ['block id', blockIds],
  ];

  uniqueIds.forEach(([label, items]) => {
    findDuplicates(items).forEach((it) =>
      errors.push(`${label} "${it}" is used more than once`),
    );
  });

  sessions.forEach((session) => {
    findDuplicates(session.exercises.map((it) => it.liftId)).forEach((it) =>
      errors.push(`session "${session.id}": lift "${it}" is there twice`),
    );
  });

  exercises.forEach(({ liftId }) => {
    if (!liftIds.includes(liftId)) errors.push(`unknown lift "${liftId}"`);
  });

  blocks.forEach((block) => {
    const { reps, weight, targetRpe, restSec, topRequires } = block;

    [reps, weight, targetRpe, restSec].forEach((range) => {
      if (range && range.min > range.max) {
        errors.push(`block "${block.id}": min ${range.min} > max ${range.max}`);
      }
    });

    if (topRequires && !blockIds.includes(topRequires.blockId)) {
      errors.push(
        `block "${block.id}": unknown block "${topRequires.blockId}"`,
      );
    }
  });

  return errors;
};
