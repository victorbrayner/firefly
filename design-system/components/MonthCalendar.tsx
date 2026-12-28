'use client';

import { useLayoutEffect, useRef } from 'react';
import { cascade } from '../motion';
import { useGlide } from '../motion/useGlide';
import { cx } from '../lib';
import { IconButton } from './Button';
import { Chevron } from './Chevron';
import css from './MonthCalendar.module.css';
import { Panel } from './Panel';

export type DayMark = 'free' | 'premium' | 'own' | 'lesson';
export type CalendarDay = {
  value: number;
  number: number;
  // Ausente em dias sem horário, que não podem ser escolhidos.
  choice?: { label: string; marks: DayMark[] };
};

type Props = {
  title: string;
  // Posição do mês na linha do tempo: define de que lado os dias entram.
  month: number;
  blanks: number; // dias vazios antes do dia 1
  days: CalendarDay[];
  selected: number | null;
  onSelect: (value: number) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  legend: { mark: DayMark; label: string }[];
};

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function MonthCalendar(props: Props) {
  const { title, month, blanks, days, selected, onSelect, onPrevious, onNext, legend } = props;
  const grid = useRef<HTMLDivElement>(null);
  const lastMonth = useRef(month);
  useGlide(grid, month);
  useLayoutEffect(() => {
    const step = month - lastMonth.current;
    lastMonth.current = month;
    if (step && grid.current)
      cascade(grid.current.querySelectorAll('[data-day]'), 24 * Math.sign(step), 0);
  }, [month]);

  return (
    <Panel aria-label="Calendário">
      <div className={css.calHead}>
        <IconButton aria-label="Mês anterior" disabled={!onPrevious} onClick={onPrevious}>
          <Chevron to="left" />
        </IconButton>
        <h2>{title}</h2>
        <IconButton aria-label="Próximo mês" disabled={!onNext} onClick={onNext}>
          <Chevron to="right" />
        </IconButton>
      </div>
      <div className={css.calGrid} ref={grid}>
        {WEEKDAYS.map((name) => (
          <span key={name} className={css.dow}>
            {name}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map(({ value, number, choice }) =>
          choice ? (
            <button
              key={value}
              type="button"
              data-day=""
              className={css.day}
              aria-pressed={value === selected}
              aria-label={choice.label}
              onClick={() => onSelect(value)}
            >
              {number}
              <span className={css.marks}>
                {choice.marks.map((mark) => (
                  <i key={mark} className={css[mark]} />
                ))}
              </span>
            </button>
          ) : (
            <span key={value} data-day="" className={cx(css.day, css.off)}>
              {number}
            </span>
          )
        )}
      </div>
      {legend.length > 0 && (
        <p className={css.legend}>
          {legend.map(({ mark, label }) => (
            <span key={mark}>
              <i className={css[mark]} /> {label}
            </span>
          ))}
        </p>
      )}
    </Panel>
  );
}
