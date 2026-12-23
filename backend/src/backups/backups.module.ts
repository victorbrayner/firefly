import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CalendarModule } from '../calendar/calendar.module';
import { EmailsModule } from '../emails/emails.module';
import { BackupFile } from './backup-file';
import { BackupStore } from './backup-store';
import { BackupsController } from './backups.controller';
import { BackupsService } from './backups.service';
import { GoogleDrive } from './google-drive';

@Module({
  imports: [AuthModule, CalendarModule, EmailsModule],
  controllers: [BackupsController],
  providers: [BackupFile, BackupsService, { provide: BackupStore, useClass: GoogleDrive }],
  exports: [BackupsService],
})
export class BackupsModule {}
