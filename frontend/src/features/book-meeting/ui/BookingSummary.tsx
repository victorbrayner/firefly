import type { ReactNode } from 'react';
import { Panel } from 'design-system';
import { KIND_NAMES, type Kind } from '@/entities/schedule';
import { calendar, formatDay, formatPrice, formatTime } from '@/shared/lib';
import css from './summary.module.css';

type Props = { kind: Kind; start: number; minutes: number; price: number; children: ReactNode };

export function BookingSummary({ kind, start, minutes, price, children }: Props) {
  return (
    <Panel as="aside" tone="night" className={css.summary}>
      <h2>{KIND_NAMES[kind]}</h2>
      <p className={css.when}>
        {formatDay(start)}
        <br />
        <strong>
          {formatTime(start)} às {formatTime(start + minutes * calendar.MINUTE)}
        </strong>
      </p>
      <p className={css.price}>{formatPrice(price)}</p>
      {children}
    </Panel>
  );
}
