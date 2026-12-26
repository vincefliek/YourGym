import React from 'react';
import classnames from 'classnames';

import { EffortLabel } from '../../model/types';
import { effort as effortUtils } from '../../utils';
import { Button } from '../Button';

import style from './style.module.scss';

interface Props {
  selected: EffortLabel[];
  onSelect: (label: EffortLabel) => void;
  /** e.g. "set-effort" for "set-effort-easy-button" */
  testIdPrefix: string;
}

/** "easy / ok / hard" buttons */
export const EffortOptions: React.FC<Props> = ({
  selected,
  onSelect,
  testIdPrefix,
}) => (
  <div className={style.effort} data-testid={testIdPrefix}>
    {effortUtils.EFFORT_OPTIONS.map(({ label }) => {
      const isSelected = selected.includes(label);
      return (
        <Button
          key={label}
          skin="zero-style"
          aria-pressed={isSelected}
          className={classnames(style.effortOption, style[label], {
            [style.selected]: isSelected,
          })}
          onClick={() => onSelect(label)}
          data-testid={`${testIdPrefix}-${label}-button`}
        >
          {label}
        </Button>
      );
    })}
  </div>
);
