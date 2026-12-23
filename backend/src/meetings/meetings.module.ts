import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CalendarModule } from '../calendar/calendar.module';
import { EmailsModule } from '../emails/emails.module';
import { OpeningsModule } from '../openings/openings.module';
import { AgendaController } from './agenda.controller';
import { AgendaService } from './agenda.service';
import { AttemptsService } from './attempts.service';
import { ChangesService } from './changes.service';
import { EventService } from './event.service';
import { MeetingsController } from './meetings.controller';
import { MeetingsService } from './meetings.service';
import { NoticesService } from './notices.service';

@Module({
  imports: [AuthModule, CalendarModule, EmailsModule, OpeningsModule],
  controllers: [AgendaController, MeetingsController],
  providers: [
    AgendaService,
    AttemptsService,
    ChangesService,
    EventService,
    MeetingsService,
    NoticesService,
  ],
})
export class MeetingsModule {}
