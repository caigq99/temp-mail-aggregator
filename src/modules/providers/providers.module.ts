import { Module } from '@nestjs/common';
import { ProviderRegistryService } from './provider-registry.service.js';
import { ProviderRouterService } from './provider-router.service.js';

@Module({
  providers: [ProviderRegistryService, ProviderRouterService],
  exports: [ProviderRegistryService, ProviderRouterService],
})
export class ProvidersModule {}
