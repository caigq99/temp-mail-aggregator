import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncService } from './sync.service.js';

@Injectable()
export class SyncScheduler {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncService: SyncService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async pollActiveMailboxes() {
    if (process.env.SYNC_ENABLED !== 'true') {
      return;
    }

    const mailboxes = await this.prisma.mailbox.findMany({
      where: { status: 'ACTIVE' },
      take: 20,
      orderBy: { updatedAt: 'asc' },
    });

    for (const mailbox of mailboxes) {
      await this.syncService.syncMailbox(mailbox.tenantId, mailbox.id);
    }
  }
}
