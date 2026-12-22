'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { TimeRange, Week } from 'contracts';
import { DayBar, FieldError, Muted, TextButton, unfold } from 'design-system';
import { calendar, useNarrow } from '@/shared/lib';
import { saveDayAction } from '../api/save-day-action';
import { nextRange, rangeErrors, validRanges } from '../model/ranges';
import css from './mentor-availability.module.css';

const { toClock, toMinutes } = calendar;
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const TIMES = Array.from({ length: 31 }, (_, i) => toClock(7 * 60 + i * 30));

type Change = (weekday: number, ranges: TimeRange[]) => void;

export const WeekPlan = ({ week, onChange }: { week: Week; onChange: Change }) => (
  <div className={css.weekplan}>
    {ORDER.map((weekday) => (
      <DayPlan key={weekday} weekday={weekday} ranges={week[weekday]} onChange={onChange} />
    ))}
  </div>
);

type DayProps = { weekday: number; ranges: TimeRange[]; onChange: Change };

function DayPlan({ weekday, ranges, onChange }: DayProps) {
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLSpanElement>(null);
  const [saving, save] = useSaveDay(weekday);
  const errors = rangeErrors(ranges);
  const name = DAYS[weekday];
  const id = `plan-${weekday}`;
  useLayoutEffect(() => {
    if (narrow && open) unfold(body.current);
  }, [narrow, open]);

  const update = (next: TimeRange[]) => {
    onChange(weekday, next);
    save(next);
  };
  const change = (i: number, patch: Partial<TimeRange>) =>
    update(ranges.map((range, j) => (j === i ? { ...range, ...patch } : range)));
  const remove = (i: number) => {
    update(ranges.filter((_, j) => j !== i));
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
          ranges={validRanges(ranges).map(({ start, end }) => ({
            start: toMinutes(start),
            end: toMinutes(end),
            premium: false,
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
          <TextButton onClick={() => update([...ranges, nextRange(ranges)])}>
            Adicionar faixa
          </TextButton>
        </span>
        <div role="status">
          {errors.some(Boolean) ? (
            <Muted>
              Este dia só é salvo depois da correção. Até lá, vale o que já estava salvo.
            </Muted>
          ) : (
            <Muted>{{ idle: '', saving: 'Salvando…', saved: 'Salvo.', failed: '' }[saving]}</Muted>
          )}
        </div>
        {saving === 'failed' && (
          <FieldError role="alert">
            Não foi possível salvar.{' '}
            <TextButton onClick={() => save(ranges)}>Tentar de novo</TextButton>
          </FieldError>
        )}
      </div>
    </section>
  );
}

type Saving = 'idle' | 'saving' | 'saved' | 'failed';

/* Salva o dia a cada mudança. Só a resposta da última mudança aparece na tela. */
function useSaveDay(weekday: number) {
  const [saving, setSaving] = useState<Saving>('idle');
  const last = useRef(0);
  const save = async (ranges: TimeRange[]) => {
    const turn = ++last.current;
    if (rangeErrors(ranges).some(Boolean)) return setSaving('idle');
    setSaving('saving');
    const ok = await saveDayAction(weekday, ranges).catch(() => false);
    if (turn === last.current) setSaving(ok ? 'saved' : 'failed');
  };
  return [saving, save] as const;
}

function DaySummary({ ranges, invalid }: { ranges: TimeRange[]; invalid: boolean }) {
  if (invalid)
    return (
      <span className={css.planSum}>
        <FieldError>Revise os horários</FieldError>
      </span>
    );
  return (
    <span className={css.planSum}>
      {ranges.length ? (
        ranges.map(({ start, end }) => (
          <span key={start}>
            {start} às {end}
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
