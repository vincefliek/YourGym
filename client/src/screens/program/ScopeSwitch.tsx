import React from 'react';

import { Button } from '../../components';
import { ProgramChangeScope } from '../../model/types';

import style from './style.module.scss';

interface Props {
  scope: ProgramChangeScope;
  onChange: (scope: ProgramChangeScope) => void;
}

const OPTIONS: { scope: ProgramChangeScope; label: string }[] = [
  { scope: 'session', label: 'Only this workout' },
  { scope: 'untilEnd', label: 'Till the end of the plan' },
];

export const ScopeSwitch: React.FC<Props> = ({ scope, onChange }) => (
  <div className={style.chips}>
    {OPTIONS.map((it) => (
      <Button
        key={it.scope}
        skin="zero-style"
        className={style.chip}
        aria-pressed={it.scope === scope}
        onClick={() => onChange(it.scope)}
        data-testid={`scope-${it.scope}-button`}
      >
        {it.label}
      </Button>
    ))}
  </div>
);
