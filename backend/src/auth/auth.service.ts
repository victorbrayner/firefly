import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { LoginFinish, LoginResult, LoginStart, MentorSession } from 'contracts';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { GoogleLogin } from './google-login';
import { seal } from './secret-box';

const SESSION_DAYS = 30;
const random = () => randomBytes(32).toString('base64url');
// O banco guarda só o resumo: quem o ler não consegue entrar com ele.
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
    private readonly google: GoogleLogin,
  ) {}

  async start(): Promise<LoginStart> {
    const account = await this.prisma.googleAccount.findUnique({
      where: { email: this.env.MENTOR_EMAIL },
      select: { email: true },
    });
    const [state, nonce] = [random(), random()];
    // Sem autorização guardada, só a tela de consentimento devolve uma.
    const url = this.google.authorizationUrl({ state, nonce, askConsent: !account });
    return { url, state, nonce };
  }

  async finish({ code, nonce }: LoginFinish): Promise<LoginResult> {
    const { email, emailVerified, refreshToken, canUseCalendar } = await this.google.exchange(
      code,
      nonce,
    );
    if (!emailVerified || email !== this.env.MENTOR_EMAIL)
      return { status: 'refused', reason: 'wrongAccount' };
    if (!canUseCalendar) {
      // A próxima tentativa volta a pedir a permissão.
      await this.prisma.googleAccount.deleteMany({ where: { email } });
      return { status: 'refused', reason: 'missingCalendar' };
    }
    if (refreshToken) {
      const sealed = seal(refreshToken, this.env.ENCRYPTION_KEY, email);
      await this.prisma.googleAccount.upsert({
        where: { email },
        create: { email, refreshToken: sealed },
        update: { refreshToken: sealed },
      });
    }

    const now = Date.now();
    const token = random();
    const expiresAt = new Date(now + SESSION_DAYS * 86_400_000);
    await this.prisma.$transaction([
      this.prisma.mentorSession.deleteMany({ where: { expiresAt: { lt: new Date(now) } } }),
      this.prisma.mentorSession.create({ data: { tokenHash: hash(token), email, expiresAt } }),
    ]);
    return { status: 'ok', token, expiresAt: expiresAt.toISOString() };
  }

  async findSession(token: string): Promise<MentorSession | null> {
    const row = await this.prisma.mentorSession.findUnique({ where: { tokenHash: hash(token) } });
    if (!row || row.expiresAt <= new Date() || row.email !== this.env.MENTOR_EMAIL) return null;
    return { email: row.email, expiresAt: row.expiresAt.toISOString() };
  }

  async end(token: string): Promise<void> {
    await this.prisma.mentorSession.deleteMany({ where: { tokenHash: hash(token) } });
  }
}
