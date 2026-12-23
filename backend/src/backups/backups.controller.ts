import { Controller, Get, UseGuards } from '@nestjs/common';
import type { BackupStatus } from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { BackupsService } from './backups.service';

/* Para avisar o mentor em toda a área dele. */
@Controller('backups')
@UseGuards(MentorGuard)
export class BackupsController {
  constructor(private readonly backups: BackupsService) {}

  @Get('status')
  status(): Promise<BackupStatus> {
    return this.backups.status();
  }
}
