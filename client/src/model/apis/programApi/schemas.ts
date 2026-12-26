import type { Schema } from 'jsonschema';

const nullable = (schema: Schema): Schema => ({
  anyOf: [schema, { type: 'null' }],
});

const id: Schema = { type: 'string', minLength: 1 };
const weight: Schema = { type: 'number', minimum: 0 };
const rpe: Schema = { type: 'number', minimum: 1, maximum: 10 };
const range = (item: Schema): Schema => ({
  type: 'object',
  properties: { min: item, max: item },
  required: ['min', 'max'],
});

const planBlock: Schema = {
  type: 'object',
  properties: {
    id,
    role: { enum: ['top', 'work', 'test'] },
    sets: { type: 'integer', minimum: 1 },
    optionalSets: { type: 'integer', minimum: 0 },
    reps: range({ type: 'integer', minimum: 1 }),
    weight: nullable(range(weight)),
    targetRpe: range(rpe),
    capKg: nullable(weight),
    topRequires: nullable({
      type: 'object',
      properties: { blockId: id, weight, maxRpe: rpe },
      required: ['blockId', 'weight', 'maxRpe'],
    }),
    restSec: nullable(range({ type: 'integer', minimum: 0 })),
  },
  required: [
    'id',
    'role',
    'sets',
    'optionalSets',
    'reps',
    'weight',
    'targetRpe',
    'capKg',
    'topRequires',
    'restSec',
  ],
};

const weightChange: Schema = {
  type: 'object',
  oneOf: [
    {
      properties: {
        type: { enum: ['kg', 'percent'] },
        value: { type: 'number' },
      },
      required: ['type', 'value'],
    },
    { properties: { type: { enum: ['holdLast'] } }, required: ['type'] },
  ],
};

const programSession: Schema = {
  type: 'object',
  properties: {
    id,
    slot: id,
    name: id,
    optional: { type: 'boolean' },
    exercises: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          liftId: id,
          note: nullable({ type: 'string' }),
          blocks: { type: 'array', items: planBlock, minItems: 1 },
          weightChange: nullable(weightChange),
        },
        required: ['liftId', 'note', 'blocks', 'weightChange'],
      },
    },
  },
  required: ['id', 'slot', 'name', 'optional', 'exercises'],
};

const doneBlock: Schema = {
  type: 'object',
  properties: {
    blockId: id,
    liftId: id,
    role: { enum: ['top', 'work', 'test'] },
    minKg: nullable(weight),
    prescribedKg: nullable(weight),
    sets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          repetitions: { type: 'number' },
          weight: { type: 'number' },
          effort: nullable(rpe),
        },
        required: ['repetitions', 'weight'],
      },
    },
  },
  required: ['blockId', 'liftId', 'role', 'minKg', 'prescribedKg', 'sets'],
};

const programEvent: Schema = {
  type: 'object',
  oneOf: [
    {
      properties: {
        type: { enum: ['sessionDone'] },
        sessionId: id,
        startedAt: id,
        blocks: { type: 'array', items: doneBlock },
      },
      required: ['type', 'sessionId', 'startedAt', 'blocks'],
    },
    {
      properties: { type: { enum: ['sessionSkipped'] }, sessionId: id },
      required: ['type', 'sessionId'],
    },
    {
      properties: {
        type: { enum: ['weekSet'] },
        reason: { enum: ['start', 'repeat', 'manual'] },
      },
      required: ['type', 'reason'],
    },
  ],
  properties: { at: id, week: { type: 'integer' } },
  required: ['at', 'week'],
};

export const programSchema: Schema = {
  id: '/Program',
  type: 'object',
  properties: {
    id,
    name: id,
    status: { enum: ['active', 'archived'] },
    templateIds: { type: 'object', additionalProperties: { type: 'string' } },
    lifts: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          id,
          name: id,
          stepKg: { type: 'number', exclusiveMinimum: 0 },
          allowOverPlan: { type: 'boolean' },
          hardLastSetOk: { type: 'boolean' },
          hardTopLowersWork: { type: 'boolean' },
          calibrationWeek: nullable({ type: 'integer' }),
        },
        required: [
          'id',
          'name',
          'stepKg',
          'allowOverPlan',
          'hardLastSetOk',
          'hardTopLowersWork',
          'calibrationWeek',
        ],
      },
    },
    weeks: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer', minimum: 1 },
          sessions: { type: 'array', minItems: 1, items: programSession },
        },
        required: ['number', 'sessions'],
      },
    },
    events: { type: 'array', items: programEvent },
  },
  required: ['id', 'name', 'status', 'templateIds', 'lifts', 'weeks', 'events'],
};

export const programsSchema: Schema = {
  id: '/Programs',
  type: 'array',
  items: { $ref: '/Program' },
};
