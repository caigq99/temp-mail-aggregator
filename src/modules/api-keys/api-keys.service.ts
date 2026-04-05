import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hashApiKey } from '../../common/crypto/api-key-hash.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TenantsService } from '../tenants/tenants.service.js';

export type AuthenticatedRequestContext = {
  apiKeyId: string;
  tenantId: string;
};

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantsService: TenantsService,
    private readonly configService: ConfigService,
  ) {}

  async authenticate(rawKey: string): Promise<AuthenticatedRequestContext | null> {
    const pepper = this.configService.getOrThrow<string>('API_KEY_HASH_PEPPER');
    const keyHash = hashApiKey(rawKey, pepper);
    const apiKey = await this.prisma.apiKey.findUnique({
      where: { keyHash },
    });

    if (!apiKey || apiKey.status !== 'ACTIVE') {
      return null;
    }

    const tenant = await this.tenantsService.findActiveById(apiKey.tenantId);
    if (!tenant) {
      return null;
    }

    await this.prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    return {
      apiKeyId: apiKey.id,
      tenantId: tenant.id,
    };
  }
}
