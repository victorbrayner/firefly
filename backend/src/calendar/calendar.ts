import { ServiceUnavailableException } from '@nestjs/common';

export type Period = { start: Date; end: Date };
export type NewEvent = Period & { id: string; title: string; description: string };

// A agenda do mentor. O resto do sistema só conhece esta classe, não o Google.
export abstract class Calendar {
  /* Rejeita quando não dá para usar a agenda. */
  abstract ping(): Promise<void>;
  /* Compromissos que ocupam o mentor entre os dois instantes. */
  abstract busy(period: Period): Promise<Period[]>;
  /* Repetir com o mesmo id não cria outro evento. O link é nulo enquanto a sala não fica pronta. */
  abstract create(event: NewEvent): Promise<{ meetLink: string | null }>;
  /* Falso quando o evento não existe mais na agenda. */
  abstract move(id: string, period: Period): Promise<boolean>;
  /* Onde está o evento de cada encontro; nulo quando não existe mais na agenda. */
  abstract locate(meetings: (Period & { id: string })[]): Promise<Map<string, Period | null>>;
  abstract remove(id: string): Promise<void>;
}

/* `disconnected`: só um novo login do mentor resolve. `failed`: vale tentar de novo. */
export class CalendarUnavailable extends ServiceUnavailableException {
  constructor(readonly reason: 'disconnected' | 'failed') {
    super({ message: 'Calendar unavailable', reason });
  }
}
