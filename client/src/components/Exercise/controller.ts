import { Controller } from './types';

export const controller = (): Controller => {
  return {
    isSaveDisabledDefault: (data) => {
      return !data.name.trim().length;
    },
  };
};

controller.storeDataAccessors = [] as string[];
