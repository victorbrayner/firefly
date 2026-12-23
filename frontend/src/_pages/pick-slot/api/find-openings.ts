import { unstable_rethrow } from 'next/navigation';
import { OpeningsSchema, type Openings } from 'contracts';
import { request } from '@/shared/api';

/* Nulo quando a API não responde. */
export const findOpenings = (): Promise<Openings | null> =>
  request('/openings', OpeningsSchema).catch((error: unknown) => {
    unstable_rethrow(error);
    console.error('Os horários livres não carregaram.', error);
    return null;
  });
