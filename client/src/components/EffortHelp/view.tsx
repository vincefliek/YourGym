import React from 'react';

import { EffortTag } from '../EffortTag';

/** Text for `HelpButton`, the same on all screens */
export const EffortHelp: React.FC = () => (
  <>
    <p>
      <EffortTag label="easy" /> you could do 3 more reps
    </p>
    <p>
      <EffortTag label="ok" /> 2 more reps
    </p>
    <p>
      <EffortTag label="hard" /> 1 more rep or none
    </p>
  </>
);
