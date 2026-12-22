import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { open } from '../auth/secret-box';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { CalendarUnavailable } from './calendar';

const TokenSchema = z.object({ access_token: z.string(), expires_in: z.number() });

/* Troca a autorização guardada por um acesso de curta duração. */
@Injectable()
export class GoogleAccess {
  private readonly logger = new Logger(GoogleAccess.name);
  // Só economiza chamadas: perdê-lo não muda nada.
  private cached?: { source: string; token: string; until: number };

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
  ) {}

  async token(): Promise<string> {
    const email = this.env.MENTOR_EMAIL;
    const account = await this.prisma.googleAccount.findUnique({ where: { email } });
    if (!account) throw new CalendarUnavailable('disconnected');
    const source = account.refreshToken;
    if (this.cached?.source === source && this.cached.until > Date.now()) return this.cached.token;

    let refreshToken: string;
    try {
      refreshToken = open(source, this.env.ENCRYPTION_KEY, email);
    } catch {
      return this.disconnect(source, 'autorização ilegível');
    }
    const response = await fetch(this.env.GOOGLE_TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: this.env.GOOGLE_CLIENT_ID,
        client_secret: this.env.GOOGLE_CLIENT_SECRET,
      }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    const body: unknown = await response?.json().catch(() => null);
    if (
      response?.status === 400 &&
      z.object({ error: z.literal('invalid_grant') }).safeParse(body).success
    )
      return this.disconnect(source, 'autorização revogada ou vencida');
    const parsed = TokenSchema.safeParse(body);
    if (!response?.ok || !parsed.success) {
      this.logger.warn(`O Google não renovou o acesso: ${response?.status ?? 'sem resposta'}`);
      throw new CalendarUnavailable('failed');
    }
    const { access_token: token, expires_in: seconds } = parsed.data;
    this.cached = { source, token, until: Date.now() + (seconds - 60) * 1000 };
    return token;
  }

  forget(): void {
    this.cached = undefined;
  }

  // Sem autorização guardada, o próximo login pede uma nova. Só apaga a que
  // falhou: o mentor pode ter acabado de entrar de novo.
  private async disconnect(source: string, reason: string): Promise<never> {
    this.logger.warn(`Google desligado: ${reason}`);
    await this.prisma.googleAccount.deleteMany({
      where: { email: this.env.MENTOR_EMAIL, refreshToken: source },
    });
    throw new CalendarUnavailable('disconnected');
  }
}
