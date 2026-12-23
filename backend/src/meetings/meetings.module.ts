import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { OpeningsModule } from '../openings/openings.module';
import { MeetingsController } from './meetings.controller';
import { MeetingsService } from './meetings.service';

@Module({
  imports: [CalendarModule, OpeningsModule],
  controllers: [MeetingsController],
  providers: [MeetingsService],
})
export class MeetingsModule {}
