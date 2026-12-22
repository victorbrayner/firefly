import { Injectable } from '@nestjs/common';
import { DayRangesSchema, type TimeRange, type Week } from 'contracts';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async week(): Promise<Week> {
    const days = await this.prisma.availabilityDay.findMany();
    return Array.from({ length: 7 }, (_, weekday) =>
      DayRangesSchema.parse(days.find((day) => day.weekday === weekday)?.ranges ?? []),
    );
  }

  /* Troca todas as faixas do dia de uma vez, para nunca valer uma mistura. */
  async setDay(weekday: number, ranges: TimeRange[]): Promise<void> {
    const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start));
    await this.prisma.availabilityDay.upsert({
      where: { weekday },
      create: { weekday, ranges: sorted },
      update: { ranges: sorted },
    });
  }
}
