import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { Calendar } from './calendar';
import { CalendarController } from './calendar.controller';
import { GoogleAccess } from './google-access';
import { GoogleCalendar } from './google-calendar';

@Module({
  imports: [AuthModule],
  controllers: [CalendarController],
  providers: [GoogleAccess, { provide: Calendar, useClass: GoogleCalendar }],
  exports: [Calendar, GoogleAccess],
})
export class CalendarModule {}
