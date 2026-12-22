'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, FieldError, Hint, Panel, TextButton, TextField, toast } from 'design-system';
import {
  parseBlock,
  scheduleActions,
  type Block,
  type BlockInput,
  type ScheduleState,
} from '@/entities/schedule';
import { routes } from '@/shared/config';
import { calendar, formatPeriod } from '@/shared/lib';
import css from './mentor-availability.module.css';

const EMPTY = { from: '', to: '' };
type Failure = { field: keyof BlockInput; error: string };

export function BlockedDays({ schedule }: { schedule: ScheduleState }) {
  const { now, blocks, meetings } = schedule;
  const [input, setInput] = useState<BlockInput>(EMPTY);
  const [failure, setFailure] = useState<Failure | null>(null);
  const from = useRef<HTMLInputElement>(null);
  const to = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typo = [from, to].find(({ current }) => current?.validity.badInput);
    const parsed = typo
      ? {
          field: typo === to ? ('to' as const) : ('from' as const),
          error: 'Confira a data digitada.',
        }
      : parseBlock(input, now);
    if ('error' in parsed) {
      setFailure(parsed);
      (parsed.field === 'to' ? to : from).current?.focus();
      return;
    }
    scheduleActions.block(parsed.block);
    setFailure(null);
    setInput(EMPTY);
    toast(`${formatPeriod(parsed.block.first, parsed.block.last)}: sem novos agendamentos.`);
  };
  const unblock = (block: Block) => {
    scheduleActions.unblock(block);
    from.current?.focus();
    toast(`${formatPeriod(block.first, block.last)}: aberto de novo para agendamentos.`);
  };

  const today = calendar.startOfDay(now);
  const field = (name: keyof BlockInput) => ({
    type: 'date',
    min: calendar.toDateInput(today),
    max: calendar.toDateInput(calendar.addDays(today, 365)),
    value: input[name],
    onChange: (event: { target: { value: string } }) =>
      setInput({ ...input, [name]: event.target.value }),
    ...(failure && { 'aria-invalid': true, 'aria-describedby': 'block-error' }),
  });
  const kept = ({ first, last }: Block) =>
    meetings.filter(
      ({ status, start }) =>
        status === 'confirmed' && start > now && start >= first && start < calendar.addDays(last, 1)
    ).length;

  return (
    <Panel className={css.blocks} aria-labelledby="h-block">
      <h2 id="h-block">Dias sem atendimento</h2>
      <Hint>Feriado, viagem ou folga: nesses dias ninguém consegue agendar.</Hint>
      <form className={css.blockForm} onSubmit={submit} noValidate>
        <TextField label="Dia" ref={from} {...field('from')} />
        <TextField label="Até (opcional)" ref={to} {...field('to')} />
        <Button type="submit" variant="primary">
          Bloquear
        </Button>
        {failure && (
          <FieldError id="block-error" role="alert">
            {failure.error}
          </FieldError>
        )}
      </form>
      {blocks.length > 0 && (
        <ul className={css.blockList}>
          {blocks.map((block) => {
            const label = formatPeriod(block.first, block.last);
            const count = kept(block);
            return (
              <li key={block.first}>
                <div>
                  <strong>{label}</strong>
                  {count > 0 && (
                    <small>
                      {count === 1
                        ? '1 encontro já marcado continua valendo'
                        : `${count} encontros já marcados continuam valendo`}
                      . <Link href={routes.mentor}>Ver na agenda</Link>
                    </small>
                  )}
                </div>
                <TextButton aria-label={`Desbloquear ${label}`} onClick={() => unblock(block)}>
                  Desbloquear
                </TextButton>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
