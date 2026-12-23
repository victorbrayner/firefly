import { FREE_INTERVAL_DAYS, MAX_NO_SHOWS, type BookRefusal } from 'contracts';
import { addDays, dayInBrasilia } from '../common/brasilia';

export type PastSession = {
  start: Date;
  end: Date;
  attendance: 'attended' | 'noshow' | null;
};

/* Por que esta pessoa não pode ter uma mentoria grátis neste horário, se for o caso. */
export function refuseFree(history: PastSession[], start: Date, now: Date): BookRefusal | null {
  const missed = history.filter(({ attendance }) => attendance === 'noshow');
  if (missed.length >= MAX_NO_SHOWS) return { reason: 'paused' };
  if (history.some(({ end }) => end > now)) return { reason: 'alreadyBooked' };
  // Sem presença marcada, o encontro conta como feito. A falta não prende ao intervalo.
  const done = history.filter(({ attendance }) => attendance !== 'noshow');
  if (!done.length) return null;
  const last = new Date(Math.max(...done.map((item) => +item.start)));
  const from = addDays(dayInBrasilia(last), FREE_INTERVAL_DAYS);
  return dayInBrasilia(start) < from ? { reason: 'tooSoon', from } : null;
}
