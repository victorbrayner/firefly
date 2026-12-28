import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CalendarModule } from '../calendar/calendar.module';
import { EmailsModule } from '../emails/emails.module';
import { OpeningsModule } from '../openings/openings.module';
import { AgendaController } from './agenda.controller';
import { AgendaService } from './agenda.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { AttemptsService } from './attempts.service';
import { ChangesService } from './changes.service';
import { ErasureService } from './erasure.service';
import { EventService } from './event.service';
import { MeetingsController } from './meetings.controller';
import { MeetingsService } from './meetings.service';
import { NoticesService } from './notices.service';
import { RemindersService } from './reminders.service';
import { RetriesService } from './retries.service';
import { StudentsController } from './students.controller';

@Module({
  imports: [AuthModule, CalendarModule, EmailsModule, OpeningsModule],
  controllers: [AgendaController, AttendanceController, MeetingsController, StudentsController],
  providers: [
    AgendaService,
    AttemptsService,
    AttendanceService,
    ChangesService,
    ErasureService,
    EventService,
    MeetingsService,
    NoticesService,
    RemindersService,
    RetriesService,
  ],
  exports: [RemindersService, RetriesService],
})
export class MeetingsModule {}
