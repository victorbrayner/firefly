'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import type { Block } from 'contracts';
import { Button, FieldError, Hint, Panel, TextButton, TextField, toast } from 'design-system';
import { useSchedule } from '@/entities/schedule';
import { routes } from '@/shared/config';
import { blockAction, unblockAction } from '../api/block-actions';
import {
  covers,
  describeBlock,
  lastBlockableDay,
  parseBlock,
  type BlockInput,
} from '../model/blocks';
import css from './mentor-availability.module.css';

const EMPTY = { from: '', to: '' };
// Sem campo quando a falha é do servidor.
type Failure = { field?: keyof BlockInput; error: string };

const NOT_SAVED = 'Não foi possível salvar. Tente de novo.';

export function BlockedDays({ saved, today }: { saved: Block[]; today: string }) {
  const [blocks, setBlocks] = useState(saved);
  const [pending, startTransition] = useTransition();
  // Os encontros ainda são de demonstração.
  const schedule = useSchedule();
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
      : parseBlock(input, today);
    if ('error' in parsed) {
      setFailure(parsed);
      (parsed.field === 'to' ? to : from).current?.focus();
      return;
    }
    setFailure(null);
    startTransition(async () => {
      const next = await blockAction(parsed.block).catch(() => null);
      if (!next) return setFailure({ error: NOT_SAVED });
      setBlocks(next);
      setInput(EMPTY);
      toast(`${describeBlock(parsed.block)}: sem novos agendamentos.`);
    });
  };
  const unblock = (block: Block) =>
    startTransition(async () => {
      const next = await unblockAction(block).catch(() => null);
      if (!next) return toast(NOT_SAVED);
      setBlocks(next);
      from.current?.focus();
      toast(`${describeBlock(block)}: aberto de novo para agendamentos.`);
    });

  const field = (name: keyof BlockInput) => ({
    type: 'date',
    min: today,
    max: lastBlockableDay(today),
    value: input[name],
    onChange: (event: { target: { value: string } }) =>
      setInput({ ...input, [name]: event.target.value }),
    ...(failure?.field && { 'aria-invalid': true, 'aria-describedby': 'block-error' }),
  });
  const kept = (block: Block) =>
    schedule?.meetings.filter(
      ({ status, start }) => status === 'confirmed' && start > schedule.now && covers(block, start)
    ).length ?? 0;

  return (
    <Panel className={css.blocks} aria-labelledby="h-block">
      <h2 id="h-block">Dias sem atendimento</h2>
      <Hint>Feriado, viagem ou folga: nesses dias ninguém consegue agendar.</Hint>
      <form className={css.blockForm} onSubmit={submit} noValidate>
        <TextField label="Dia" ref={from} {...field('from')} />
        <TextField label="Até (opcional)" ref={to} {...field('to')} />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Salvando…' : 'Bloquear'}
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
            const label = describeBlock(block);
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
                <TextButton
                  aria-label={`Desbloquear ${label}`}
                  disabled={pending}
                  onClick={() => unblock(block)}
                >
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
