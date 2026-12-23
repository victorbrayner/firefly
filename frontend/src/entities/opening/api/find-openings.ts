import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { OpeningsSchema, type Openings } from 'contracts';
import { request } from '@/shared/api';

/* Nulo quando a API não responde. Uma consulta por página, mesmo com várias chamadas. */
export const findOpenings = cache((): Promise<Openings | null> =>
  request('/openings', OpeningsSchema).catch((error: unknown) => {
    unstable_rethrow(error);
    console.error('Os horários livres não carregaram.', error);
    return null;
  })
);
