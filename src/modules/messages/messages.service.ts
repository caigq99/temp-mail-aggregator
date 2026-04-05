import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async listMailboxMessages(tenantId: string, mailboxId: string) {
    const rows = await this.prisma.message.findMany({
      where: { tenantId, mailboxId },
      orderBy: { receivedAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      mailboxId: row.mailboxId,
      subject: row.subject,
      fromAddress: row.fromAddress,
      receivedAt: row.receivedAt?.toISOString() ?? null,
    }));
  }

  async getMessage(tenantId: string, messageId: string) {
    const row = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      include: { body: true },
    });

    if (!row) {
      throw new NotFoundException({
        code: 'MESSAGE_NOT_FOUND',
        message: 'Message not found',
      });
    }

    return {
      id: row.id,
      mailboxId: row.mailboxId,
      subject: row.subject,
      fromAddress: row.fromAddress,
      receivedAt: row.receivedAt?.toISOString() ?? null,
      textBody: row.body?.textBody ?? null,
      htmlBody: row.body?.htmlBody ?? null,
      headers: row.body?.headersJson ?? {},
    };
  }
}
