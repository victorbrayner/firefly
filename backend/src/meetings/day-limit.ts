import type { PrismaService } from '../prisma/prisma.service';

const DAY = 86_400_000;
// Cancelamentos do mesmo e-mail em 24 horas. Como só há uma mentoria marcada por vez, quem chega
// aqui também não tem mais o que cancelar.
const MAX_CANCELED = 2;

/* Agendar e cancelar em ciclo gastaria os e-mails do dia e encheria a caixa de outra pessoa.
   `dayLimit` vale para o site todo e conta cada agendamento e cada cancelamento, que mandam dois
   e-mails cada. Cancelar nunca é recusado. */
export async function reachedDayLimit(
  db: Pick<PrismaService, 'meeting'>,
  email: string,
  dayLimit: number,
): Promise<boolean> {
  const since = { gte: new Date(Date.now() - DAY) };
  const [ownCanceled, booked, canceled] = await Promise.all([
    db.meeting.count({ where: { email, canceledAt: since } }),
    db.meeting.count({ where: { createdAt: since } }),
    db.meeting.count({ where: { canceledAt: since } }),
  ]);
  return ownCanceled >= MAX_CANCELED || booked + canceled >= dayLimit;
}
