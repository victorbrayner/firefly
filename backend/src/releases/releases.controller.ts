import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ReleaseSchema, type Release } from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ReleasesService } from './releases.service';

@Controller('releases')
@UseGuards(MentorGuard)
export class ReleasesController {
  constructor(private readonly releases: ReleasesService) {}

  @Get()
  list(): Promise<string[]> {
    return this.releases.list();
  }

  @Post()
  @HttpCode(200)
  release(@Body(new ZodValidationPipe(ReleaseSchema)) release: Release): Promise<string[]> {
    return this.releases.release(release);
  }
}
