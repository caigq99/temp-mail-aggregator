import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { UsageService } from '../usage/usage.service.js';
import { ProviderRegistryService } from './provider-registry.service.js';

@ApiTags('providers')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('providers')
export class ProvidersController {
  constructor(
    private readonly registry: ProviderRegistryService,
    private readonly usageService: UsageService,
  ) {}

  @Get()
  async list(@Req() req: { auth: { apiKeyId: string; tenantId: string } }) {
    const providers = this.registry.list().map((provider) => ({
      code: provider.descriptor.code,
      displayName: provider.descriptor.displayName,
      status: provider.descriptor.status,
      capabilities: provider.descriptor.capabilities,
      isDefaultCandidate: provider.descriptor.status !== 'down',
    }));

    await this.usageService.record({
      tenantId: req.auth.tenantId,
      apiKeyId: req.auth.apiKeyId,
      eventType: 'providers.list',
      resourceType: 'provider',
      status: 'success',
      metadata: { count: providers.length },
    });

    return providers;
  }
}
