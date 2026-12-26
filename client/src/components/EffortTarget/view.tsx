import React from 'react';

import { PlanBlock } from '../../model/types';
import { programFormat } from '../../utils';
import { EffortTag } from '../EffortTag';

interface Props {
  block: Pick<PlanBlock, 'targetRpe'>;
}

/** Planned effort, one tag or two of them for a range, e.g. "easy" "ok" */
export const EffortTarget: React.FC<Props> = ({ block }) => (
  <span data-testid="effort-target">
    {programFormat.getEffortTargetLabels(block).map((label) => (
      <EffortTag key={label} label={label} />
    ))}
  </span>
);
