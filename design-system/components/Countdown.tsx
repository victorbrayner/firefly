import type { ReactNode } from 'react';
import css from './Countdown.module.css';

/* Anel que se esvazia; `left` vai de 1 (cheio) a 0. */
export function Countdown({ left, children }: { left: number; children: ReactNode }) {
  return (
    <div className={css.timer}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20" />
        <circle
          cx="24"
          cy="24"
          r="20"
          className={css.run}
          pathLength="100"
          style={{ strokeDashoffset: 100 - left * 100 }}
        />
      </svg>
      <p>{children}</p>
    </div>
  );
}
