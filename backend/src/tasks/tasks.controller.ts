import { Controller, HttpCode, Post } from '@nestjs/common';
import { RetriesService } from '../meetings/retries.service';

/* Chamada a cada 30 minutos por netlify/functions/tick.mjs. Não devolve dados e pode repetir;
   no Netlify, só quem tem a API_KEY chega até aqui. */
@Controller('tasks')
export class TasksController {
  constructor(private readonly retries: RetriesService) {}

  @Post('run')
  @HttpCode(204)
  run(): Promise<void> {
    return this.retries.run();
  }
}
