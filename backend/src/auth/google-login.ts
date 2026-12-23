import { BadGatewayException, Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ENV, type Env } from '../config/env';

// Ver, criar e apagar eventos só nas agendas do próprio mentor.
export const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events.owned';
// Ver e mexer só nos arquivos do Google Drive criados pelo próprio Firefly.
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

const TokenResponseSchema = z.object({
  id_token: z.string(),
  scope: z.string(),
  // Só vem quando a pessoa autoriza pela tela de consentimento.
  refresh_token: z.string().optional(),
});

const ClaimsSchema = z.object({
  iss: z.enum(['https://accounts.google.com', 'accounts.google.com']),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  email: z.string(),
  email_verified: z.union([z.boolean(), z.string()]).transform((value) => String(value) === 'true'),
});

export type GoogleIdentity = {
  email: string;
  emailVerified: boolean;
  refreshToken?: string;
  canUseCalendar: boolean;
  canUseDrive: boolean;
};

@Injectable()
export class GoogleLogin {
  private readonly logger = new Logger(GoogleLogin.name);
  private readonly redirectUri: string;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.redirectUri = new URL('/mentor/entrar/retorno', env.SITE_URL).href;
  }

  authorizationUrl(options: { state: string; nonce: string; askConsent: boolean }): string {
    const url = new URL(this.env.GOOGLE_AUTH_URL);
    url.search = new URLSearchParams({
      client_id: this.env.GOOGLE_CLIENT_ID,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: `openid email ${CALENDAR_SCOPE} ${DRIVE_SCOPE}`,
      access_type: 'offline',
      prompt: options.askConsent ? 'consent' : 'select_account',
      state: options.state,
      nonce: options.nonce,
    }).toString();
    return url.href;
  }

  async exchange(code: string, nonce: string): Promise<GoogleIdentity> {
    const response = await fetch(this.env.GOOGLE_TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: this.env.GOOGLE_CLIENT_ID,
        client_secret: this.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => this.fail('sem resposta'));
    if (!response.ok) this.fail(`status ${response.status}`);

    const tokens = TokenResponseSchema.safeParse(await response.json().catch(() => null));
    if (!tokens.success) this.fail('resposta inesperada');
    const claims = this.readClaims(tokens.data.id_token);
    const { GOOGLE_CLIENT_ID } = this.env;
    if (claims.aud !== GOOGLE_CLIENT_ID || claims.nonce !== nonce || claims.exp * 1000 < Date.now())
      this.fail('identidade não confere');

    const scopes = tokens.data.scope.split(' ');
    return {
      email: claims.email.toLowerCase(),
      emailVerified: claims.email_verified,
      refreshToken: tokens.data.refresh_token,
      canUseCalendar: scopes.includes(CALENDAR_SCOPE),
      canUseDrive: scopes.includes(DRIVE_SCOPE),
    };
  }

  // A assinatura não é conferida porque o token vem direto do Google, por HTTPS e
  // com a nossa credencial; o Google documenta que isso basta.
  private readClaims(idToken: string) {
    try {
      const payload = Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8');
      return ClaimsSchema.parse(JSON.parse(payload));
    } catch {
      return this.fail('identidade ilegível');
    }
  }

  // O registro nunca leva o código nem os tokens.
  private fail(reason: string): never {
    this.logger.warn(`Login no Google recusado: ${reason}`);
    throw new BadGatewayException('Google login failed');
  }
}
