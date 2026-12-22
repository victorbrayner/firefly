import { config } from 'dotenv';
import { z } from 'zod';

// Fora do Docker, carrega o .env do backend ou da raiz. Variáveis já definidas
// no ambiente (compose, CI) têm precedência.
config({ path: '.env', quiet: true });
config({ path: '../.env', quiet: true });

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  DATABASE_URL: z.string().url(),
  // Lista separada por vírgula de origens permitidas.
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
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
