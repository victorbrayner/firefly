import { MIN_ADVANCE_HOURS, SESSION_MINUTES, type Block, type Week } from 'contracts';
import type { Period } from '../calendar/calendar';
import { addDays, addMonths, instantInBrasilia } from '../common/brasilia';

const MINUTE = 60_000;

export type Agenda = {
  now: Date;
  week: Week;
  months: string[];
  blocks: Block[];
  busy: Period[];
};

/* Início de cada mentoria que ainda cabe na agenda, em ordem. */
export function openStarts({ now, week, months, blocks, busy }: Agenda): Date[] {
  const earliest = now.getTime() + MIN_ADVANCE_HOURS * 60 * MINUTE;
  const starts: Date[] = [];
  for (const month of months) {
    const end = `${addMonths(month, 1)}-01`;
    for (let day = `${month}-01`; day < end; day = addDays(day, 1)) {
      if (blocks.some(({ first, last }) => day >= first && day <= last)) continue;
      for (const range of week[new Date(day).getUTCDay()]) {
        const close = instantInBrasilia(day, range.end).getTime();
        let start = instantInBrasilia(day, range.start).getTime();
        for (; start + SESSION_MINUTES * MINUTE <= close; start += SESSION_MINUTES * MINUTE) {
          const finish = start + SESSION_MINUTES * MINUTE;
          const taken = busy.some((item) => start < +item.end && +item.start < finish);
          if (start >= earliest && !taken) starts.push(new Date(start));
        }
      }
    }
  }
  return starts;
}
