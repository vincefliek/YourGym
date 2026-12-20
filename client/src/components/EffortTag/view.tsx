import React from 'react';
import { Badge } from '@mantine/core';

import { EffortLabel } from '../../model/types';

import style from './style.module.scss';

interface Props {
  label: EffortLabel | null;
  className?: string;
  'data-testid'?: string;
}

const COLORS: Record<EffortLabel, string> = {
  easy: 'green',
  ok: 'yellow',
  hard: 'red',
};

/** Small colored "easy / ok / hard" tag of a completed set */
export const EffortTag = ({ label, className, ...props }: Props) => {
  if (!label) return null;

  return (
    <Badge
      component="span"
      size="xs"
      radius="sm"
      variant="light"
      color={COLORS[label]}
      className={className ?? style.effortTag}
      data-testid={props['data-testid'] ?? 'effort-tag'}
    >
      {label}
    </Badge>
  );
};
