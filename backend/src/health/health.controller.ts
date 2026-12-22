import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthStatusSchema, type HealthStatus } from 'contracts';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      // 503 faz o healthcheck do container falhar quando o banco cai.
      throw new ServiceUnavailableException(HealthStatusSchema.parse({ status: 'down' }));
    }
    return HealthStatusSchema.parse({ status: 'ok' });
  }
}
