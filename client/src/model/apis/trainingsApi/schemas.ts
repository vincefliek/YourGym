export const allTrainingsSchema = {
  id: '/AllTrainingsSchema',
  type: 'array',
  items: {
    $ref: '/TrainingSchema',
  },
};

export const trainingSchema = {
  id: '/TrainingSchema',
  type: 'object',
  properties: {
    id: {
      type: 'string',
    },
    name: {
      type: 'string',
    },
    exercises: {
      type: 'array',
      items: {
        $ref: '/ExerciseSchema',
      },
    },
  },
  required: ['id', 'name', 'exercises'],
};

export const exerciseSchema = {
  id: '/ExerciseSchema',
  type: 'object',
  properties: {
    id: {
      type: 'string',
    },
    name: {
      type: 'string',
    },
    sets: {
      type: 'array',
      items: {
        $ref: '/SetSchema',
      },
    },
  },
  required: ['id', 'name', 'sets'],
};

export const setSchema = {
  id: '/SetSchema',
  type: 'object',
  properties: {
    id: {
      type: 'string',
    },
    repetitions: {
      type: 'number',
    },
    weight: {
      type: 'number',
    },
    time: {
      type: 'string',
    },
    // RPE
    effort: {
      type: ['number', 'null'],
      minimum: 1,
      maximum: 10,
    },
  },
  required: ['id', 'repetitions', 'weight'],
};

export const completedTrainingsSchema = {
  id: '/CompletedTrainingsSchema',
  type: 'array',
  items: {
    $ref: '/CompletedTrainingSchema',
  },
};

export const completedTrainingSchema = {
  id: '/CompletedTrainingSchema',
  type: 'object',
  properties: {
    id: {
      type: 'string',
    },
    name: {
      type: 'string',
    },
    exercises: {
      type: 'array',
      items: {
        $ref: '/CompletedExerciseSchema',
      },
    },
    createdInDbAt: {
      type: 'string',
    },
    updatedInDbAt: {
      type: 'string',
    },
  },
  required: ['id', 'name', 'exercises'],
};

export const completedExerciseSchema = {
  id: '/CompletedExerciseSchema',
  type: 'object',
  properties: {
    id: {
      type: 'string',
    },
    name: {
      type: 'string',
    },
    sets: {
      type: 'array',
      items: {
        $ref: '/SetSchema',
      },
    },
  },
  required: ['id', 'name', 'sets'],
};

export const exerciseTypesSchema = {
  id: '/ExerciseTypesSchema',
  type: 'array',
  items: {
    $ref: '/ExerciseTypeSchema',
  },
};

export const exerciseTypeSchema = {
  id: '/ExerciseTypeSchema',
  type: 'object',
  properties: {
    group: {
      type: 'string',
    },
    value: {
      type: 'string',
    },
    label: {
      type: 'string',
    },
  },
  required: ['group', 'value', 'label'],
};
