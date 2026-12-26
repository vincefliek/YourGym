import { DoneBlock, PlanBlock, ProgramLift, Set } from '../../types';
import { autoregulateSession } from './autoregulateSession';
import { changeProgram } from './changeProgram';
import {
  createBlock,
  createDoneBlock,
  createDoneEvent,
  createLift,
  createProgram,
} from './test/createTestProgram';

const RPE = { easy: 7, ok: 8, hard: 9 };

/** weight of the 2nd week after `done` in the 1st one */
const chooseWeight = (
  block: Partial<PlanBlock>,
  done: DoneBlock[],
  lift?: Partial<ProgramLift>,
) => {
  const program = createProgram(
    [[createBlock({ id: 'w1' })], [createBlock({ id: 'w2', ...block })]],
    createLift(lift),
    done.length ? [createDoneEvent(1, 5, done)] : [],
  );
  return autoregulateSession(program, 'w2d1')[0].blocks[0];
};

describe('autoregulateSession', () => {
  it.each([
    ['easy → top', [85, 87.5], 82.5, ['easy', 'easy', 'easy'], 87.5],
    ['ok → middle', [92.5, 97.5], 90, ['ok', 'ok', 'ok'], 95],
    ['middle is rounded down', [75, 80], 70, ['easy', 'ok', 'ok'], 77.5],
    ['hard only in the last set → ok', [90, 92.5], 87.5, ['ok', 'hard'], 90],
    ['hard at the bottom → repeat', [90, 92.5], 85, ['ok', 'hard', 'hard'], 85],
    ['no effort → bottom', [85, 87.5], 82.5, [null, null], 85],
  ] as const)('%s', (_, [min, max], doneWeight, efforts, expected) => {
    const { weight } = chooseWeight({ weight: { min, max } }, [
      createDoneBlock(doneWeight, [...efforts]),
    ]);

    expect(weight).toBe(expected);
  });

  it('uses the bottom of the range without any history', () => {
    const { weight } = chooseWeight({ weight: { min: 85, max: 87.5 } }, []);

    expect(weight).toBe(85);
  });

  it('"hard" above the bottom → bottom of the next range', () => {
    const { weight } = chooseWeight({ weight: { min: 90, max: 92.5 } }, [
      createDoneBlock(87.5, ['hard', 'hard', 'hard'], { minKg: 85 }),
    ]);

    expect(weight).toBe(90);
  });

  it('looks at work sets when there was no top set last week', () => {
    const { weight } = chooseWeight(
      { role: 'top', sets: 1, weight: { min: 80, max: 82.5 } },
      [createDoneBlock(75, ['ok', 'ok', 'ok'])],
    );

    expect(weight).toBe(80);
  });

  it.each([
    [82.5, 82.5],
    [85, 85],
  ])(
    'allows 85 only when 85 was easy before (%s → %s)',
    (doneWeight, expected) => {
      const { weight } = chooseWeight(
        {
          role: 'top',
          sets: 1,
          weight: { min: 82.5, max: 85 },
          capKg: 85,
          topRequires: { blockId: 'single', weight: 85, maxRpe: RPE.easy },
        },
        [
          createDoneBlock(doneWeight, ['easy'], {
            role: 'top',
            blockId: 'single',
          }),
        ],
      );

      expect(weight).toBe(expected);
    },
  );

  it('counts "easy" as "ok" when the weight was lower than planned', () => {
    const { weight, overPlanKg } = chooseWeight(
      { weight: { min: 90, max: 95 } },
      [createDoneBlock(80, ['easy', 'easy'], { prescribedKg: 85 })],
    );

    expect(weight).toBe(92.5);
    expect(overPlanKg).toBe(null);
  });

  describe('above the plan', () => {
    const range = { weight: { min: 85, max: 87.5 } };
    const easy = [createDoneBlock(82.5, ['easy', 'easy', 'easy'])];

    it('only offers one more step when everything was easy', () => {
      const { weight, overPlanKg } = chooseWeight(range, easy);

      expect(weight).toBe(87.5);
      expect(overPlanKg).toBe(90);
    });

    it.each([
      ['one set was ok', [createDoneBlock(82.5, ['easy', 'ok'])], {}, {}],
      ['one set is unmarked', [createDoneBlock(82.5, ['easy', null])], {}, {}],
      ['the lift forbids it', easy, { allowOverPlan: false }, {}],
      ['it is above the cap', easy, {}, { capKg: 87.5 }],
    ])('offers nothing when %s', (_, done, lift, block) => {
      expect(chooseWeight({ ...range, ...block }, done, lift).overPlanKg).toBe(
        null,
      );
    });
  });

  describe('changes of the weight', () => {
    const program = createProgram(
      [
        [createBlock({ id: 'w1', weight: { min: 82.5, max: 82.5 } })],
        [createBlock({ id: 'w2', weight: { min: 85, max: 87.5 } })],
      ],
      createLift(),
      [createDoneEvent(1, 5, [createDoneBlock(82.5, ['easy'])])],
    );
    const change = (weightChange: any) =>
      autoregulateSession(
        changeProgram(program, {
          type: 'changeWeight',
          sessionId: 'w2d1',
          liftId: null,
          scope: 'session',
          weightChange,
        }),
        'w2d1',
      )[0].blocks[0];

    it('−5% after a bad night, planned weight stays the same', () => {
      expect(change({ type: 'percent', value: -5 })).toMatchObject({
        weight: 82.5,
        prescribedKg: 87.5,
        overPlanKg: null,
      });
    });

    it('holds the last weight', () => {
      expect(change({ type: 'holdLast' }).weight).toBe(82.5);
    });
  });

  describe('during the workout', () => {
    const createSet = (
      blockId: string,
      weight: number,
      effort: number,
    ): Set => ({
      id: blockId,
      repetitions: 1,
      weight,
      effort,
      done: true,
      plan: {
        blockId,
        prescribedKg: weight,
        reason: '',
        isOptional: false,
        isEditedByUser: false,
      },
    });
    const program = createProgram(
      [
        [
          createBlock({
            id: 'single',
            role: 'top',
            weight: { min: 85, max: 85 },
          }),
          createBlock({
            id: 'attempt',
            role: 'test',
            weight: { min: 90, max: 92.5 },
            topRequires: { blockId: 'single', weight: 85, maxRpe: RPE.easy },
          }),
          createBlock({ id: 'work', weight: { min: 77.5, max: 77.5 } }),
        ],
      ],
      createLift({ hardTopLowersWork: true }),
    );
    const getWeights = (inProgressSets: Set[]) =>
      autoregulateSession(program, 'w1d1', {
        inProgressSets,
      })[0].blocks.map((it) => it.weight);

    it.each([
      ['no single yet', [], [85, 90, 77.5]],
      ['easy single', [createSet('single', 85, RPE.easy)], [85, 92.5, 77.5]],
      ['ok single', [createSet('single', 85, RPE.ok)], [85, 90, 77.5]],
      ['hard single', [createSet('single', 85, RPE.hard)], [85, 90, 75]],
    ])('%s', (_, sets, expected) => {
      expect(getWeights(sets)).toEqual(expected);
    });
  });

  it('uses the same weight in a repeated week, or the bottom after "hard"', () => {
    const repeat = (effort: 'ok' | 'hard') =>
      autoregulateSession(
        createProgram(
          [[createBlock({ id: 'w1', weight: { min: 85, max: 90 } })]],
          createLift(),
          [
            createDoneEvent(1, 5, [
              createDoneBlock(87.5, [effort, effort], { blockId: 'w1' }),
            ]),
            { type: 'weekSet', week: 1, at: '' as any, reason: 'repeat' },
          ],
        ),
        'w1d1',
      )[0].blocks[0].weight;

    expect(repeat('ok')).toBe(87.5);
    expect(repeat('hard')).toBe(85);
  });

  it('takes the last weight when the plan has no weight', () => {
    const program = createProgram([[createBlock()]]);

    expect(
      autoregulateSession(program, 'w1d1', { lastWeights: { Deadlift: 60 } })[0]
        .blocks[0].weight,
    ).toBe(60);
  });
});
