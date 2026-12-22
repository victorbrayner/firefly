import { Body, Controller, Get, HttpCode, Param, Put, UseGuards } from '@nestjs/common';
import { DayPlanSchema, WeekdaySchema, type DayPlan, type Week } from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AvailabilityService } from './availability.service';

@Controller('availability')
@UseGuards(MentorGuard)
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get()
  week(): Promise<Week> {
    return this.availability.week();
  }

  @Put(':weekday')
  @HttpCode(204)
  setDay(
    @Param('weekday', new ZodValidationPipe(WeekdaySchema)) weekday: number,
    @Body(new ZodValidationPipe(DayPlanSchema)) { ranges }: DayPlan,
  ): Promise<void> {
    return this.availability.setDay(weekday, ranges);
  }
}
