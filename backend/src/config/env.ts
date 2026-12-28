import { config } from 'dotenv';
import { z } from 'zod';

// Fora do Docker, carrega o .env do backend ou da raiz. Variáveis já definidas
// no ambiente (compose, CI) têm precedência.
config({ path: '.env', quiet: true });
config({ path: '../.env', quiet: true });

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  DATABASE_URL: z.url(),
  // Lista separada por vírgula de origens permitidas.
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  // Endereço público do site, para onde o Google devolve o mentor.
  SITE_URL: z.url().default('http://localhost:3000'),
  // Única conta do Google que entra na área do mentor.
  MENTOR_EMAIL: z.email().toLowerCase(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  // Só mudam no desenvolvimento e nos testes, que usam e2e/fake-google.
  GOOGLE_AUTH_URL: z.url().default('https://accounts.google.com/o/oauth2/v2/auth'),
  GOOGLE_TOKEN_URL: z.url().default('https://oauth2.googleapis.com/token'),
  GOOGLE_CALENDAR_URL: z.url().default('https://www.googleapis.com/calendar/v3'),
  GOOGLE_DRIVE_URL: z.url().default('https://www.googleapis.com'),
  // Protege a autorização do Google guardada no banco: 32 bytes em base64
  // (openssl rand -base64 32). Se for trocada, o mentor precisa entrar de novo.
  ENCRYPTION_KEY: z
    .string()
    .transform((value) => Buffer.from(value, 'base64'))
    .refine((key) => key.length === 32, 'precisa ter 32 bytes em base64'),
  // Envio de e-mails (ADR 0017). RESEND_URL só muda no desenvolvimento e nos testes.
  RESEND_API_KEY: z.string().min(1),
  RESEND_URL: z.url().default('https://api.resend.com'),
  EMAIL_FROM: z.string().min(1).default('Firefly <firefly@brayner.dev>'),
  // Agendamentos e cancelamentos que o site aceita em 24 horas: cada um manda 2 dos 100 e-mails
  // diários do Resend. Sobra para lembretes e avisos.
  DAY_LIMIT: z.coerce.number().int().positive().default(35),
  // Chave entre o servidor do frontend e a API. Obrigatória só na função do
  // Netlify, onde a API fica em um endereço público.
  API_KEY: z.preprocess((value) => value || undefined, z.string().min(32).optional()),
});

export type Env = z.infer<typeof EnvSchema>;

export const ENV = Symbol('ENV');

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`);
  }
  return parsed.data;
}
