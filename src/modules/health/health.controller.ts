import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

const healthPayload = {
  ok: true,
  service: 'temp-mail-aggregator',
} as const;

@ApiTags('health')
@Controller()
export class HealthController {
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
        data: healthPayload,
        meta: null,
      },
    },
  })
  getReady() {
    return healthPayload;
  }
}
