import { Module } from '@nestjs/common';
import { MailGwProvider } from './adapters/mail-gw.provider.js';
import { MailTmProvider } from './adapters/mail-tm.provider.js';
import { ProviderHttpClient } from './http/provider-http.client.js';
import { ProvidersController } from './providers.controller.js';
import { ProviderCatalogService } from './provider-catalog.service.js';
import { ProviderRegistryService } from './provider-registry.service.js';
import { ProviderRouterService } from './provider-router.service.js';

@Module({
  controllers: [ProvidersController],
  providers: [
    ProviderRegistryService,
    ProviderRouterService,
    ProviderCatalogService,
    {
      provide: MailTmProvider,
      useFactory: () => new MailTmProvider(new ProviderHttpClient()),
    },
    {
      provide: MailGwProvider,
      useFactory: () => new MailGwProvider(new ProviderHttpClient()),
    },
  ],
  exports: [ProviderRegistryService, ProviderRouterService, ProviderCatalogService],
})
export class ProvidersModule {}
