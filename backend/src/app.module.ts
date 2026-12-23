import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { AvailabilityModule } from './availability/availability.module';
import { BackupsModule } from './backups/backups.module';
import { BlocksModule } from './blocks/blocks.module';
import { CalendarModule } from './calendar/calendar.module';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { MeetingsModule } from './meetings/meetings.module';
import { OpeningsModule } from './openings/openings.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReleasesModule } from './releases/releases.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    AuthModule,
    AvailabilityModule,
    BackupsModule,
    BlocksModule,
    CalendarModule,
    HealthModule,
    MeetingsModule,
    OpeningsModule,
    ReleasesModule,
    TasksModule,
  ],
})
export class AppModule {}
