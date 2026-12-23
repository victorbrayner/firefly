'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Tag } from 'design-system';
import { bookingActions } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDay, formatTime } from '@/shared/lib';
import css from './home.module.css';

/* Quem volta à página inicial começa outra escolha. */
export function FreshStart() {
  useEffect(() => bookingActions.restart(), []);
  return null;
}

/* Leva direto aos dados, com o horário já escolhido. */
export function SlotButton({ start }: { start: number }) {
  const router = useRouter();
  const book = () => {
    bookingActions.quick('mentoria', { start, kind: 'free' });
    router.push(routes.form);
  };
  return (
    <button type="button" className={css.nextItem} data-ui="nextItem" onClick={book}>
      <span>
        <strong>
          {formatDay(start)}, {formatTime(start)}
        </strong>
        <small>Mentoria de 30 minutos</small>
      </span>
      <Tag>Grátis</Tag>
    </button>
  );
}
