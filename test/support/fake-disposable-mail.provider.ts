import { randomUUID } from 'node:crypto';
import type { DisposableMailProvider } from '../../src/modules/providers/contracts/disposable-mail-provider.interface.js';

export class FakeDisposableMailProvider implements DisposableMailProvider {
  readonly descriptor = {
    code: 'fake',
    displayName: 'Fake',
    status: 'healthy' as const,
    priority: 100,
    capabilities: {
      create: true,
      sync: true,
      delete: true,
      recovery: false,
      extend: false,
    },
  };

  async createMailbox() {
    const mailboxRef = `fake-mailbox-${randomUUID()}`;
    const address = `${mailboxRef}@example.test`;

    return {
      mailbox: {
        providerMailboxRef: mailboxRef,
        address,
        expiresAt: null,
      },
      session: {
        accountId: mailboxRef,
        address,
      },
    };
  }

  async getMailbox() {
    return {
      providerMailboxRef: 'fake-mailbox-1',
      address: 'fake-user@example.test',
      expiresAt: null,
    };
  }

  async listMessages() {
    return [
      {
        providerMessageRef: 'msg-1',
        subject: 'Your verification code',
        fromAddress: 'noreply@example.test',
        receivedAt: '2026-04-05T00:00:00.000Z',
      },
    ];
  }

  async getMessage() {
    return {
      providerMessageRef: 'msg-1',
      subject: 'Your verification code',
      fromAddress: 'noreply@example.test',
      receivedAt: '2026-04-05T00:00:00.000Z',
      textBody: 'Your verification code is 123456',
      htmlBody: '<p>Your verification code is <strong>123456</strong></p>',
    };
  }

  async deleteMailbox() {
    return;
  }
}
