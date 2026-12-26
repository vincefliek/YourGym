import React from 'react';
import { Popover } from '@mantine/core';

import { Button } from '..';
import { HelpIcon } from '../icons';

import style from './style.module.scss';

interface Props {
  /** what is explained, e.g. "Effort" */
  title: string;
  children: React.ReactNode;
  'data-testid': string;
}

/** "?" that shows a short explanation */
export const HelpButton: React.FC<Props> = ({
  title,
  children,
  'data-testid': dataTestId,
}) => (
  <Popover width={300} position="bottom" shadow="md" withArrow>
    <Popover.Target>
      <Button
        skin="zero-style"
        className={style.button}
        aria-label={`Help: ${title}`}
        data-testid={dataTestId}
      >
        <HelpIcon />
      </Button>
    </Popover.Target>
    <Popover.Dropdown className={style.dropdown} data-testid="help-text">
      <div className={style.title}>{title}</div>
      {children}
    </Popover.Dropdown>
  </Popover>
);
