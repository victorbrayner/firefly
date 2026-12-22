import { z } from 'zod';

// Login do mentor com o Google (ADR 0016). `state` e `nonce` ficam em um cookie
// do navegador e são conferidos na volta.
export const LoginStartSchema = z.object({
  url: z.url(),
  state: z.string().min(1),
  nonce: z.string().min(1),
});

export const LoginFinishSchema = z.object({
  code: z.string().min(1).max(4096),
  nonce: z.string().min(1).max(256),
});

export const LoginResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('ok'), token: z.string().min(1), expiresAt: z.iso.datetime() }),
  z.object({
    status: z.literal('refused'),
    // Outra conta, ou a conta certa sem a permissão da agenda.
    reason: z.enum(['wrongAccount', 'missingCalendar']),
  }),
]);

export const MentorSessionSchema = z.object({
  email: z.email(),
  expiresAt: z.iso.datetime(),
});

export type LoginStart = z.infer<typeof LoginStartSchema>;
export type LoginFinish = z.infer<typeof LoginFinishSchema>;
export type LoginResult = z.infer<typeof LoginResultSchema>;
export type MentorSession = z.infer<typeof MentorSessionSchema>;
