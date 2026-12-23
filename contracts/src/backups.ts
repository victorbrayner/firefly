import { z } from 'zod';

// Cópia diária do banco no Google Drive do mentor. `notAllowed`: falta a permissão do Drive.
// `late`: nem hoje nem ontem houve cópia. `lastDay` é o dia da última que deu certo.
export const BackupStatusSchema = z.object({
  status: z.enum(['ok', 'disconnected', 'notAllowed', 'late']),
  lastDay: z.iso.date().nullable(),
});

export type BackupStatus = z.infer<typeof BackupStatusSchema>;
