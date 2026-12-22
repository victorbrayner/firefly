'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import css from './Steps.module.css';

/* O vaga-lume anda pelos passos: a posição anterior sobrevive à troca de tela. */
let lastProgress = 0;

export function Steps({ items, current }: { items: readonly string[]; current: string }) {
  const index = items.indexOf(current);
  const progress = (index / (items.length - 1)) * 100;
  const [from] = useState(() => lastProgress);
  useEffect(() => {
    lastProgress = progress;
  }, [progress]);
  const track = { '--from': `${from}%`, '--to': `${progress}%` } as CSSProperties;
  return (
    <nav className={css.steps} aria-label="Etapas do agendamento">
      <div className={css.stepsTrack} aria-hidden="true">
        <span className={css.stepsFill} style={track} />
        <span className={css.stepsDot} style={track} data-steps-dot="" />
      </div>
      <ol>
        {items.map((item, i) => (
          <li
            key={item}
            style={{ '--at': i / (items.length - 1) } as CSSProperties}
            aria-current={i === index ? 'step' : undefined}
          >
            {item}
          </li>
        ))}
      </ol>
    </nav>
  );
}
