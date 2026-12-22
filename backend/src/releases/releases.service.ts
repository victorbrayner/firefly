import { BadRequestException, Injectable } from '@nestjs/common';
import { RELEASE_MONTHS_AHEAD, type Release } from 'contracts';
import { addMonths, monthInBrasilia } from '../common/brasilia';
import { PrismaService } from '../prisma/prisma.service';

/* Mês fora desta lista está fechado: ninguém vê nem marca horários nele. */
@Injectable()
export class ReleasesService {
  constructor(private readonly prisma: PrismaService) {}

  /* Meses liberados, do atual em diante, em ordem. */
  async list(): Promise<string[]> {
    const rows = await this.prisma.releasedMonth.findMany({
      where: { month: { gte: monthInBrasilia(new Date()) } },
      orderBy: { month: 'asc' },
    });
    return rows.map(({ month }) => month);
  }

  async release({ month }: Release): Promise<string[]> {
    const current = monthInBrasilia(new Date());
    if (month < current || month > addMonths(current, RELEASE_MONTHS_AHEAD))
      throw new BadRequestException('Month out of range');
    await this.prisma.releasedMonth.createMany({ data: { month }, skipDuplicates: true });
    return this.list();
  }
}
