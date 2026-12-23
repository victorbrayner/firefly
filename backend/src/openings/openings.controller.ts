import { Controller, Get } from '@nestjs/common';
import type { Openings } from 'contracts';
import { OpeningsService } from './openings.service';

/* Aberta: é o que o aluno vê, sem login. */
@Controller('openings')
export class OpeningsController {
  constructor(private readonly openings: OpeningsService) {}

  @Get()
  list(): Promise<Openings> {
    return this.openings.list();
  }
}
