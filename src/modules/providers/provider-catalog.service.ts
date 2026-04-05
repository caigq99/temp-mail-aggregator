import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailGwProvider } from './adapters/mail-gw.provider.js';
import { MailTmProvider } from './adapters/mail-tm.provider.js';
import { ProviderRegistryService } from './provider-registry.service.js';

@Injectable()
export class ProviderCatalogService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: ProviderRegistryService,
    private readonly mailTmProvider: MailTmProvider,
    private readonly mailGwProvider: MailGwProvider,
  ) {}

  async onModuleInit(): Promise<void> {
    this.registry.register(this.mailTmProvider);
    this.registry.register(this.mailGwProvider);
    await this.syncProviders();
  }

  async syncProviders(): Promise<void> {
    for (const provider of this.registry.list()) {
      await this.prisma.provider.upsert({
        where: { code: provider.descriptor.code },
        update: {
          displayName: provider.descriptor.displayName,
          status: provider.descriptor.status,
          priority: provider.descriptor.priority,
          capabilities: provider.descriptor.capabilities,
        },
        create: {
          code: provider.descriptor.code,
          displayName: provider.descriptor.displayName,
          status: provider.descriptor.status,
          priority: provider.descriptor.priority,
          capabilities: provider.descriptor.capabilities,
        },
      });
    }
  }
}
