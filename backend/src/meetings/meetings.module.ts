import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { OpeningsModule } from '../openings/openings.module';
import { AttemptsService } from './attempts.service';
import { MeetingsController } from './meetings.controller';
import { MeetingsService } from './meetings.service';

@Module({
  imports: [CalendarModule, OpeningsModule],
  controllers: [MeetingsController],
  providers: [AttemptsService, MeetingsService],
})
export class MeetingsModule {}
