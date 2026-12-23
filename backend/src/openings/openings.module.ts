import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability/availability.module';
import { BlocksModule } from '../blocks/blocks.module';
import { CalendarModule } from '../calendar/calendar.module';
import { ReleasesModule } from '../releases/releases.module';
import { OpeningsController } from './openings.controller';
import { OpeningsService } from './openings.service';

@Module({
  imports: [AvailabilityModule, BlocksModule, CalendarModule, ReleasesModule],
  controllers: [OpeningsController],
  providers: [OpeningsService],
  exports: [OpeningsService],
})
export class OpeningsModule {}
