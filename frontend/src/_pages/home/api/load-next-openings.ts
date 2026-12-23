import { findOpenings } from '@/entities/opening';
import { nextOpenings } from '../model/next-openings';

/* Nulo quando a API não responde. */
export async function loadNextOpenings() {
  const openings = await findOpenings();
  return openings && nextOpenings(openings.starts, Date.now());
}
