import { Injectable, Logger } from '@nestjs/common';
import { Mailer, type Email } from '../emails/mailer';
import { PrismaService } from '../prisma/prisma.service';

/* Avisa o aluno e, quando não foi ele que agiu, o mentor. Um e-mail que falha não desfaz o que foi feito. */
@Injectable()
export class NoticesService {
  private readonly logger = new Logger(NoticesService.name);

  constructor(
    private readonly mailer: Mailer,
    private readonly prisma: PrismaService,
  ) {}

  /* Quando o aviso saiu para o aluno; nulo se não saiu. */
  async send(id: string, toStudent: Email, toMentor?: Email): Promise<Date | null> {
    const [delivered] = await Promise.all([
      this.deliver(toStudent),
      toMentor && this.deliver(toMentor),
    ]);
    if (!delivered) return null;
    const emailedAt = new Date();
    await this.prisma.meeting.updateMany({ where: { id }, data: { emailedAt } });
    return emailedAt;
  }

  private async deliver(email: Email): Promise<boolean> {
    try {
      await this.mailer.send(email);
      return true;
    } catch (error) {
      this.logger.warn(`E-mail não enviado: ${(error as Error).message}`);
      return false;
    }
  }
}
