import { calendar } from '@/shared/lib';

export const RULES = {
  minAdvance: 24 * calendar.HOUR,
  maxAdvance: 30 * calendar.DAY,
  // Depois deste limite não dá para mudar, e cancelar não devolve o valor.
  changeLimit: 24 * calendar.HOUR,
  pixHold: 5 * calendar.MINUTE,
  freeEvery: 15 * calendar.DAY,
  maxNoShows: 2,
};
