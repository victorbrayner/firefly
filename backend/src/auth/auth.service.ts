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
      select: { canBackup: true },
    });
    const [state, nonce] = [random(), random()];
    // Só a tela de consentimento devolve uma autorização nova: sem nenhuma guardada, ou com uma
    // que não vale para as cópias de segurança, é preciso passar por ela.
    const url = this.google.authorizationUrl({ state, nonce, askConsent: !account?.canBackup });
    return { url, state, nonce };
  }

  async finish({ code, nonce }: LoginFinish): Promise<LoginResult> {
    const { email, emailVerified, refreshToken, canUseCalendar, canUseDrive } =
      await this.google.exchange(code, nonce);
    if (!emailVerified || email !== this.env.MENTOR_EMAIL)
      return { status: 'refused', reason: 'wrongAccount' };
    if (!canUseCalendar) {
      // A próxima tentativa volta a pedir a permissão.
      await this.prisma.googleAccount.deleteMany({ where: { email } });
      return { status: 'refused', reason: 'missingCalendar' };
    }
    if (refreshToken) {
      // Sem o Drive, o mentor entra assim mesmo, e a área dele mostra o que falta.
      const data = {
        refreshToken: seal(refreshToken, this.env.ENCRYPTION_KEY, email),
        canBackup: canUseDrive,
      };
      await this.prisma.googleAccount.upsert({
        where: { email },
        create: { email, ...data },
        update: data,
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
