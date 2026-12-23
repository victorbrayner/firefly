import { Inject, Injectable, Logger } from '@nestjs/common';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { originOf } from './origin';

const WINDOW = 3_600_000;
// Folga para quem divide a conexão, como em uma escola.
const MAX_ATTEMPTS = 10;

/* Limita os pedidos de agendamento de uma mesma conexão. Fica no banco porque a API
   roda em funções que não dividem memória. */
@Injectable()
export class AttemptsService {
  private readonly logger = new Logger(AttemptsService.name);

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
  ) {}

  /* Falso quando já houve tentativas demais na última hora. */
  async allow(ip: string | undefined): Promise<boolean> {
    if (!ip) {
      // Sem endereço, limitar prenderia todos os alunos juntos.
      this.logger.warn('Pedido de agendamento sem o endereço de quem pediu.');
      return true;
    }
    const origin = originOf(ip, this.env.ENCRYPTION_KEY);
    const since = new Date(Date.now() - WINDOW);
    await this.prisma.bookingAttempt.deleteMany({ where: { createdAt: { lt: since } } });
    // Grava antes de contar, para pedidos simultâneos se enxergarem.
    const { id } = await this.prisma.bookingAttempt.create({ data: { origin } });
    if ((await this.prisma.bookingAttempt.count({ where: { origin } })) <= MAX_ATTEMPTS)
      return true;
    // A tentativa recusada não estica a espera.
    await this.prisma.bookingAttempt.deleteMany({ where: { id } });
    return false;
  }
}
