import { calendar } from '@/shared/lib';

const { addDays, fromDateInput, startOfDay } = calendar;

/* Dias sem atendimento: início do primeiro e do último dia. */
export type Block = { first: number; last: number };

export const isBlocked = (blocks: Block[], day: number) =>
  blocks.some(({ first, last }) => day >= first && day <= last);

/* Períodos que se cruzam ou se encostam viram um só. */
export const addBlock = (blocks: Block[], block: Block): Block[] =>
  [...blocks, block]
    .sort((a, b) => a.first - b.first)
    .reduce<Block[]>((merged, next) => {
      const last = merged.at(-1);
      if (last && next.first <= addDays(last.last, 1)) last.last = Math.max(last.last, next.last);
      else merged.push({ ...next });
      return merged;
    }, []);

export type BlockInput = { from: string; to: string };
type Parsed = { block: Block } | { error: string; field: keyof BlockInput };

export function parseBlock({ from, to }: BlockInput, now: number): Parsed {
  const today = startOfDay(now);
  const first = fromDateInput(from);
  const last = to ? fromDateInput(to) : first;
  if (!from) return { field: 'from', error: 'Escolha o dia que você quer bloquear.' };
  if (first < today) return { field: 'from', error: 'Escolha um dia a partir de hoje.' };
  if (last < first)
    return { field: 'to', error: 'O último dia precisa ser igual ou depois do primeiro.' };
  if (last > addDays(today, 365))
    return { field: to ? 'to' : 'from', error: 'Dá para bloquear até um ano à frente.' };
  return { block: { first, last } };
}
