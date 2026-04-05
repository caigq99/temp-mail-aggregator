import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProviderRegistryService } from '../providers/provider-registry.service.js';
import { decryptSession } from '../../common/crypto/session-cipher.js';

@Injectable()
export class SyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: ProviderRegistryService,
  ) {}

  async syncMailbox(tenantId: string, mailboxId: string) {
    const mailbox = await this.prisma.mailbox.findFirst({
      where: {
        id: mailboxId,
        tenantId,
        status: 'ACTIVE',
      },
      include: {
        provider: true,
        providerSession: true,
      },
    });

    if (!mailbox || !mailbox.providerSession) {
      throw new NotFoundException({
        code: 'MAILBOX_NOT_FOUND',
        message: 'Mailbox not found',
      });
    }

    const provider = this.registry.require(mailbox.provider.code);
    const session = JSON.parse(
      decryptSession(mailbox.providerSession.sessionCiphertext, process.env.SESSION_ENCRYPTION_KEY!),
    );

    const job = await this.prisma.syncJob.create({
      data: {
        mailboxId: mailbox.id,
        triggerType: 'manual',
        status: 'running',
      },
    });

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    const summaries = await provider.listMessages(session);
    for (const summary of summaries) {
      const detail = await provider.getMessage(session, summary.providerMessageRef);
      const existing = await this.prisma.message.findUnique({
        where: {
          mailboxId_providerMessageRef: {
            mailboxId: mailbox.id,
            providerMessageRef: detail.providerMessageRef,
          },
        },
      });

      if (!existing) {
        const message = await this.prisma.message.create({
          data: {
            tenantId,
            mailboxId: mailbox.id,
            providerId: mailbox.providerId,
            providerMessageRef: detail.providerMessageRef,
            fromAddress: detail.fromAddress,
            subject: detail.subject,
            receivedAt: detail.receivedAt ? new Date(detail.receivedAt) : null,
          },
        });

        await this.prisma.messageBody.create({
          data: {
            messageId: message.id,
            textBody: detail.textBody,
            htmlBody: detail.htmlBody,
            headersJson: detail.headers ?? {},
          },
        });

        inserted += 1;
        continue;
      }

      const body = await this.prisma.messageBody.findUnique({
        where: { messageId: existing.id },
      });

      if (
        body?.textBody === detail.textBody &&
        body?.htmlBody === detail.htmlBody &&
        existing.subject === detail.subject &&
        existing.fromAddress === detail.fromAddress
      ) {
        skipped += 1;
        continue;
      }

      await this.prisma.message.update({
        where: { id: existing.id },
        data: {
          subject: detail.subject,
          fromAddress: detail.fromAddress,
          receivedAt: detail.receivedAt ? new Date(detail.receivedAt) : null,
        },
      });

      await this.prisma.messageBody.upsert({
        where: { messageId: existing.id },
        create: {
          messageId: existing.id,
          textBody: detail.textBody,
          htmlBody: detail.htmlBody,
          headersJson: detail.headers ?? {},
        },
        update: {
          textBody: detail.textBody,
          htmlBody: detail.htmlBody,
          headersJson: detail.headers ?? {},
        },
      });

      updated += 1;
    }

    await this.prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: 'success',
        inserted,
        updated,
        skipped,
        finishedAt: new Date(),
      },
    });

    return {
      mailboxId,
      inserted,
      updated,
      skipped,
    };
  }
}
