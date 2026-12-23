import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { EmailsModule } from '../emails/emails.module';
import { OpeningsModule } from '../openings/openings.module';
import { AttemptsService } from './attempts.service';
import { ChangesService } from './changes.service';
import { EventService } from './event.service';
import { MeetingsController } from './meetings.controller';
import { MeetingsService } from './meetings.service';
import { NoticesService } from './notices.service';

@Module({
  imports: [CalendarModule, EmailsModule, OpeningsModule],
  controllers: [MeetingsController],
  providers: [AttemptsService, ChangesService, EventService, MeetingsService, NoticesService],
})
export class MeetingsModule {}
