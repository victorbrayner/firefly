import { BadRequestException, Injectable } from '@nestjs/common';
import { BLOCK_MAX_DAYS_AHEAD, type Block } from 'contracts';
import { addDays, dayInBrasilia } from '../common/brasilia';
import { PrismaService } from '../prisma/prisma.service';

/* O banco guarda um registro por dia. Por isso, períodos que se cruzam ou se
   encostam viram um só, e bloquear duas vezes não muda nada. */
@Injectable()
export class BlocksService {
  constructor(private readonly prisma: PrismaService) {}

  /* Períodos de hoje em diante, em ordem. */
  async list(): Promise<Block[]> {
    const rows = await this.prisma.blockedDay.findMany({
      where: { day: { gte: new Date(dayInBrasilia(new Date())) } },
      orderBy: { day: 'asc' },
    });
    const blocks: Block[] = [];
    for (const row of rows) {
      const day = row.day.toISOString().slice(0, 10);
      const current = blocks[blocks.length - 1];
      if (current && addDays(current.last, 1) === day) current.last = day;
      else blocks.push({ first: day, last: day });
    }
    return blocks;
  }

  async block({ first, last }: Block): Promise<Block[]> {
    const today = dayInBrasilia(new Date());
    if (first < today || last > addDays(today, BLOCK_MAX_DAYS_AHEAD))
      throw new BadRequestException('Period out of range');
    const data: { day: Date }[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) data.push({ day: new Date(day) });
    await this.prisma.blockedDay.createMany({ data, skipDuplicates: true });
    return this.list();
  }

  async unblock({ first, last }: Block): Promise<Block[]> {
    await this.prisma.blockedDay.deleteMany({
      where: { day: { gte: new Date(first), lte: new Date(last) } },
    });
    return this.list();
  }
}
