import { CHANGE_LIMIT_HOURS, type Meeting } from 'contracts';
import { calendar } from '@/shared/lib';

/* `open`: ainda dá para mudar ou cancelar. `late`: passou do prazo, mas não aconteceu. */
export type Stage = 'open' | 'late' | 'over' | 'canceled';

export function stageOf({ start, end, canceled }: Meeting, now = Date.now()): Stage {
  if (canceled) return 'canceled';
  if (Date.parse(end) <= now) return 'over';
  return Date.parse(start) - now < CHANGE_LIMIT_HOURS * calendar.HOUR ? 'late' : 'open';
}
