import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: {
    tenantId?: string;
    apiKeyId?: string;
    eventType: string;
    resourceType?: string;
    resourceId?: string;
    status: 'success' | 'failure';
    metadata?: Record<string, unknown>;
  }) {
    await this.prisma.usageEvent.create({
      data: {
        tenantId: input.tenantId,
        apiKeyId: input.apiKeyId,
        eventType: input.eventType,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        status: input.status,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }
}
