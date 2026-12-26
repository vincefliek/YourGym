import { v4 as uuidv4 } from 'uuid';

type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const mapObjects = (
  items: unknown,
  update: (item: JsonObject, index: number) => JsonObject,
): unknown =>
  Array.isArray(items)
    ? items.map((it, index) => (isObject(it) ? update(it, index) : it))
    : items;

/**
 * Lets the imported JSON be short: AI writes only what matters for training,
 * ids and technical fields are added here.
 *
 * It doesn't check anything, wrong values are found by the validation later.
 */
export const fillProgramDefaults = (data: unknown): unknown => {
  if (!isObject(data)) return data;

  return {
    // a plan without id is always a new plan
    id: uuidv4(),
    status: 'active',
    templateIds: {},
    events: [],
    ...data,
    lifts: mapObjects(data.lifts, (lift) => ({
      stepKg: 2.5,
      allowOverPlan: false,
      hardLastSetOk: false,
      hardTopLowersWork: false,
      calibrationWeek: null,
      ...lift,
    })),
    weeks: mapObjects(data.weeks, (week, weekIndex) => {
      const number = week.number ?? weekIndex + 1;

      return {
        ...week,
        number,
        sessions: mapObjects(week.sessions, (session) => {
          const slot = session.slot ?? session.name;
          const sessionId = session.id ?? `w${number}-${slot}`;

          return {
            optional: false,
            ...session,
            id: sessionId,
            slot,
            exercises: mapObjects(session.exercises, (exercise) => ({
              note: null,
              weightChange: null,
              ...exercise,
              blocks: mapObjects(exercise.blocks, (block, blockIndex) => ({
                id: `${sessionId}-${exercise.liftId}-${blockIndex + 1}`,
                role: 'work',
                optionalSets: 0,
                weight: null,
                capKg: null,
                topRequires: null,
                restSec: null,
                ...block,
              })),
            })),
          };
        }),
      };
    }),
  };
};
