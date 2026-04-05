import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/app-config.module.js';
import { ApiKeysModule } from './modules/api-keys/api-keys.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MailboxesModule } from './modules/mailboxes/mailboxes.module.js';
import { MessagesModule } from './modules/messages/messages.module.js';
import { PrismaModule } from './modules/prisma/prisma.module.js';
import { ProvidersModule } from './modules/providers/providers.module.js';
import { SyncModule } from './modules/sync/sync.module.js';
import { TenantsModule } from './modules/tenants/tenants.module.js';
import { UsageModule } from './modules/usage/usage.module.js';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    HealthModule,
    ProvidersModule,
    TenantsModule,
    ApiKeysModule,
    AuthModule,
    MailboxesModule,
    SyncModule,
    MessagesModule,
    UsageModule,
  ],
})
export class AppModule {}
