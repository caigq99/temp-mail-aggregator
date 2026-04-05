import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { decryptSession, encryptSession } from '../../common/crypto/session-cipher.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProviderRegistryService } from '../providers/provider-registry.service.js';
import { ProviderRouterService } from '../providers/provider-router.service.js';
import type { CreateMailboxDto } from './dto/create-mailbox.dto.js';

@Injectable()
export class MailboxesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: ProviderRegistryService,
    private readonly router: ProviderRouterService,
  ) {}

  async create(tenantId: string, input: CreateMailboxDto) {
    const providers = this.registry.list();
    const selected = this.router.select(
      providers.map((item) => item.descriptor),
      input,
    );
    const provider = this.registry.require(selected.code);
    const result = await provider.createMailbox(input);

    return this.prisma.$transaction(async (tx) => {
      const providerRecord = await tx.provider.findUniqueOrThrow({
        where: { code: selected.code },
      });

      const mailbox = await tx.mailbox.create({
        data: {
          tenantId,
          providerId: providerRecord.id,
          address: result.mailbox.address,
          providerMailboxRef: result.mailbox.providerMailboxRef,
          expiresAt: result.mailbox.expiresAt ? new Date(result.mailbox.expiresAt) : null,
          metadata: (result.mailbox.metadata ?? {}) as Prisma.InputJsonValue,
        },
      });

      await tx.providerSession.create({
        data: {
          mailboxId: mailbox.id,
          providerId: providerRecord.id,
          sessionCiphertext: encryptSession(
            JSON.stringify(result.session),
            process.env.SESSION_ENCRYPTION_KEY!,
          ),
        },
      });

      return this.toMailboxResponse({
        id: mailbox.id,
        providerCode: selected.code,
        address: mailbox.address,
        status: mailbox.status,
        expiresAt: mailbox.expiresAt,
        createdAt: mailbox.createdAt,
        updatedAt: mailbox.updatedAt,
      });
    });
  }

  async list(tenantId: string) {
    const rows = await this.prisma.mailbox.findMany({
      where: { tenantId },
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) =>
      this.toMailboxResponse({
        id: row.id,
        providerCode: row.provider.code,
        address: row.address,
        status: row.status,
        expiresAt: row.expiresAt,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }),
    );
  }

  async get(tenantId: string, mailboxId: string) {
    const row = await this.prisma.mailbox.findFirst({
      where: { id: mailboxId, tenantId },
      include: { provider: true },
    });

    if (!row) {
      throw new NotFoundException({
        code: 'MAILBOX_NOT_FOUND',
        message: 'Mailbox not found',
      });
    }

    return this.toMailboxResponse({
      id: row.id,
      providerCode: row.provider.code,
      address: row.address,
      status: row.status,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async remove(tenantId: string, mailboxId: string) {
    const mailbox = await this.prisma.mailbox.findFirst({
      where: { id: mailboxId, tenantId },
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

    await provider.deleteMailbox(session);

    const updated = await this.prisma.mailbox.update({
      where: { id: mailbox.id },
      data: { status: 'DELETED' },
      include: { provider: true },
    });

    return this.toMailboxResponse({
      id: updated.id,
      providerCode: updated.provider.code,
      address: updated.address,
      status: updated.status,
      expiresAt: updated.expiresAt,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    });
  }

  private toMailboxResponse(input: {
    id: string;
    providerCode: string;
    address: string;
    status: string;
    expiresAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: input.id,
      provider: input.providerCode,
      address: input.address,
      status: input.status.toLowerCase(),
      expiresAt: input.expiresAt?.toISOString() ?? null,
      createdAt: input.createdAt.toISOString(),
      updatedAt: input.updatedAt.toISOString(),
    };
  }
}
