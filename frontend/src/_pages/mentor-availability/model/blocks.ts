import { BLOCK_MAX_DAYS_AHEAD, type Block } from 'contracts';
import { calendar, formatPeriod } from '@/shared/lib';

const { addDays, fromDateInput, toDateInput } = calendar;

export type BlockInput = { from: string; to: string };
type Parsed = { block: Block } | { error: string; field: keyof BlockInput };

export const lastBlockableDay = (today: string) =>
  toDateInput(addDays(fromDateInput(today), BLOCK_MAX_DAYS_AHEAD));

/* Dias no formato 2027-01-31: a ordem do texto é a das datas. */
export function parseBlock({ from, to }: BlockInput, today: string): Parsed {
  const last = to || from;
  if (!from) return { field: 'from', error: 'Escolha o dia que você quer bloquear.' };
  if (from < today) return { field: 'from', error: 'Escolha um dia a partir de hoje.' };
  if (last < from)
    return { field: 'to', error: 'O último dia precisa ser igual ou depois do primeiro.' };
  if (last > lastBlockableDay(today))
    return { field: to ? 'to' : 'from', error: 'Dá para bloquear até um ano à frente.' };
  return { block: { first: from, last } };
}

export const describeBlock = ({ first, last }: Block) =>
  formatPeriod(fromDateInput(first), fromDateInput(last));

/* O instante está dentro do período bloqueado? */
export const covers = ({ first, last }: Block, time: number) => {
  const day = toDateInput(time);
  return day >= first && day <= last;
};
