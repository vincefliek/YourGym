/** Short format of the plan, the rest is added by the import */
const PLAN_EXAMPLE = {
  name: '4-week strength plan',
  lifts: [
    { id: 'bench', name: 'Barbell Bench Press', stepKg: 2.5 },
    { id: 'curl', name: 'Standing Dumbbell Curl', stepKg: 1 },
  ],
  weeks: [
    {
      number: 1,
      sessions: [
        {
          name: 'Day 1',
          optional: false,
          exercises: [
            {
              liftId: 'bench',
              note: 'Pause on the chest',
              blocks: [
                {
                  role: 'top',
                  sets: 1,
                  reps: { min: 1, max: 1 },
                  weight: { min: 80, max: 82.5 },
                  targetRpe: { min: 7, max: 8 },
                  restSec: { min: 180, max: 240 },
                },
                {
                  role: 'work',
                  sets: 3,
                  optionalSets: 1,
                  reps: { min: 5, max: 5 },
                  weight: { min: 70, max: 75 },
                  targetRpe: { min: 8, max: 8 },
                  restSec: { min: 120, max: 180 },
                },
              ],
            },
            {
              liftId: 'curl',
              note: null,
              blocks: [
                {
                  role: 'work',
                  sets: 3,
                  reps: { min: 10, max: 12 },
                  weight: null,
                  targetRpe: { min: 8, max: 8 },
                  restSec: { min: 60, max: 90 },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** The user sends it to any AI chat and gets JSON of the plan back */
export const createAiPrompt = (exerciseNames: string[]): string =>
  `You are a strength coach. Help me create a training plan for my workout app YourGym.

Go step by step:
1. In one short message ask me about my goal, experience, number of weeks, workouts per week, equipment, injuries, and what I lift now (weight × reps in the main exercises). Then wait for my answer. Talk to me in the language of my answers.
2. Show me the plan as a short readable text and ask what to change. Be careful with weights: if you are not sure, start lighter.
3. When I agree, send the whole plan as JSON in one code block, without comments and without skipped parts. I will paste it into the app.

How the app works:
- After every set I mark the effort: easy (RPE 7), ok (RPE 8) or hard (RPE 9).
- Next week the app picks the weight from the range in the plan: easy → top of the range, ok → middle, hard → bottom. So give ranges of 2.5–5 kg for the main exercises where it makes sense.

Rules for JSON:
- Follow the structure of the example exactly. All weights are in kg.
- "lifts" is the list of all exercises, each one is there once. "stepKg" is the smallest weight step for it.
- Take exercise names from the list below when they fit. Otherwise write a short name in English.
- "weeks" has every week in full, even if the weeks are similar.
- A workout has the same "name" in all weeks. "optional": true is for a workout that can be missed.
- An exercise is used only once per workout. Different kinds of sets go to its "blocks".
- "role": "top" is for the heaviest set before the work sets, "work" is for work sets, "test" is for a max attempt.
- "optionalSets" are extra sets to do only if the last one was easy, 0 by default.
- "weight": null means "the same weight as last time". Use it for small exercises.
- "targetRpe" is from 7 to 9. "restSec" is in seconds.
- "note" is a short technique hint in my language, or null.

Exercises in the app:
${exerciseNames.map((it) => `- ${it}`).join('\n')}

Example of JSON (use it only as the format, not as the plan):
\`\`\`json
${JSON.stringify(PLAN_EXAMPLE, null, 1)}
\`\`\`
`;

/** Asks AI to fix the plan that can't be imported */
export const createAiFixPrompt = (errors: string[]): string =>
  `The app can't import this plan:
${errors.map((it) => `- ${it}`).join('\n')}

Fix it and send the whole JSON again in one code block.
`;
