import { Controller, HttpCode, Post } from '@nestjs/common';
import { BackupsService } from '../backups/backups.service';
import { RemindersService } from '../meetings/reminders.service';
import { RetriesService } from '../meetings/retries.service';

/* Chamada a cada 30 minutos por netlify/functions/tick.mjs. Não devolve dados e pode repetir;
   no Netlify, só quem tem a API_KEY chega até aqui. */
@Controller('tasks')
export class TasksController {
  constructor(
    private readonly retries: RetriesService,
    private readonly reminders: RemindersService,
    private readonly backups: BackupsService,
  ) {}

  @Post('run')
  @HttpCode(204)
  async run(): Promise<void> {
    const began = Date.now();
    // Primeiro as salas que faltam, para o lembrete já levar o link. Uma falha não impede as
    // tarefas seguintes.
    try {
      await this.retries.run();
    } finally {
      try {
        await this.reminders.run();
      } finally {
        await this.backups.run(began);
      }
    }
  }
}
