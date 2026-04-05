import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service.js';

const healthPayload = {
  ok: true,
  service: 'temp-mail-aggregator',
} as const;

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  @ApiOkResponse({
    description: 'Service liveness probe',
    schema: {
      example: {
        data: healthPayload,
        meta: null,
      },
    },
  })
  getHealth() {
    return healthPayload;
  }

  @Get('ready')
  @ApiOkResponse({
    description: 'Service readiness probe',
    schema: {
      example: {
        data: {
          ok: true,
          database: 'up',
        },
        meta: null,
      },
    },
  })
  async getReady() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { ok: true, database: 'up' };
  }
}
