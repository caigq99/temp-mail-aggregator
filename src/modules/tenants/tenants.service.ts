import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveById(id: string) {
    return this.prisma.tenant.findFirst({
      where: {
        id,
        status: 'ACTIVE',
      },
    });
  }
}
