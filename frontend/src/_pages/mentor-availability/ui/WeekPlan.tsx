'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { DayBar, FieldError, Muted, Segmented, TextButton, unfold } from 'design-system';
import {
  nextRange,
  rangeErrors,
  scheduleActions,
  type Range,
  type RangeKind,
  type ScheduleState,
} from '@/entities/schedule';
import { calendar, useNarrow } from '@/shared/lib';
import css from './mentor-availability.module.css';

const { toClock, toMinutes } = calendar;
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const TIMES = Array.from({ length: 31 }, (_, i) => toClock(7 * 60 + i * 30));
const KINDS: { value: RangeKind; label: string }[] = [
  { value: 'free', label: 'Grátis' },
  { value: 'premium', label: 'Premium' },
];

export const WeekPlan = ({ week }: { week: ScheduleState['week'] }) => (
  <div className={css.weekplan}>
    {ORDER.map((weekday) => (
      <DayPlan key={weekday} weekday={weekday} ranges={week[weekday]} />
    ))}
  </div>
);

function DayPlan({ weekday, ranges }: { weekday: number; ranges: Range[] }) {
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLSpanElement>(null);
  const errors = rangeErrors(ranges);
  const name = DAYS[weekday];
  const id = `plan-${weekday}`;
  useLayoutEffect(() => {
    if (narrow && open) unfold(body.current);
  }, [narrow, open]);

  const save = (next: Range[]) => scheduleActions.setRanges(weekday, next);
  const change = (i: number, patch: Partial<Range>) =>
    save(ranges.map((range, j) => (j === i ? { ...range, ...patch } : range)));
  const remove = (i: number) => {
    save(ranges.filter((_, j) => j !== i));
    add.current?.querySelector('button')?.focus();
  };

  return (
    <section className={css.plan}>
      <h3>
        {narrow ? (
          <button
            type="button"
            className={css.planToggle}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            <span className={css.planName}>{name}</span>
            <DaySummary ranges={ranges} invalid={errors.some(Boolean)} />
          </button>
        ) : (
          name
        )}
      </h3>
      <div className={css.planBody} id={id} ref={body} hidden={narrow && !open}>
        <DayBar
          ranges={ranges
            .filter((_, i) => !errors[i])
            .map(({ start, end, kind }) => ({
              start: toMinutes(start),
              end: toMinutes(end),
              premium: kind === 'premium',
            }))}
        />
        {ranges.map((range, i) => (
          <div className={css.range} key={i}>
            <div className={css.rangeTime}>
              <TimeSelect
                label={`Início, ${name}`}
                value={range.start}
                onChange={(start) => change(i, { start })}
              />
              <span>às</span>
              <TimeSelect
                label={`Fim, ${name}`}
                value={range.end}
                onChange={(end) => change(i, { end })}
              />
            </div>
            <Segmented
              small
              label="Tipo da faixa"
              options={KINDS}
              value={range.kind}
              onChange={(kind) => change(i, { kind })}
            />
            <TextButton
              aria-label={`Remover faixa de ${range.start} às ${range.end}, ${name}`}
              onClick={() => remove(i)}
            >
              Remover
            </TextButton>
            {errors[i] && <FieldError role="alert">{errors[i]}</FieldError>}
          </div>
        ))}
        {!ranges.length && <Muted>Sem atendimento.</Muted>}
        <span ref={add}>
          <TextButton onClick={() => save([...ranges, nextRange(ranges)])}>
            Adicionar faixa
          </TextButton>
        </span>
      </div>
    </section>
  );
}

function DaySummary({ ranges, invalid }: { ranges: Range[]; invalid: boolean }) {
  if (invalid)
    return (
      <span className={css.planSum}>
        <FieldError>Revise os horários</FieldError>
      </span>
    );
  return (
    <span className={css.planSum}>
      {ranges.length ? (
        ranges.map(({ start, end, kind }) => (
          <span key={start}>
            {start} às {end}, {kind === 'free' ? 'grátis' : 'premium'}
          </span>
        ))
      ) : (
        <span>Sem atendimento</span>
      )}
    </span>
  );
}

const TimeSelect = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => (
  <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
    {TIMES.map((time) => (
      <option key={time}>{time}</option>
    ))}
  </select>
);
