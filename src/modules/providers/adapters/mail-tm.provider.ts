import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { DisposableMailProvider } from '../contracts/disposable-mail-provider.interface.js';
import type {
  CreateMailboxRequest,
  ProviderMessageDetail,
  ProviderMessageSummary,
  ProviderSessionState,
} from '../contracts/provider.types.js';
import { ProviderHttpClient } from '../http/provider-http.client.js';

type DomainListResponse = {
  'hydra:member': Array<{
    domain: string;
  }>;
};

type AccountResponse = {
  id: string;
  address: string;
};

type TokenResponse = {
  token: string;
};

type MessageListResponse = {
  'hydra:member': Array<{
    id: string;
    from?: { address?: string };
    subject?: string;
    createdAt?: string;
  }>;
};

type MessageDetailResponse = {
  id: string;
  from?: { address?: string };
  subject?: string;
  createdAt?: string;
  text?: string;
  html?: string[];
};

@Injectable()
export class MailTmProvider implements DisposableMailProvider {
  protected readonly baseUrl: string = 'https://api.mail.tm';

  readonly descriptor = {
    code: 'mail-tm',
    displayName: 'Mail.tm',
    status: 'healthy' as const,
    priority: 20,
    capabilities: {
      create: true,
      sync: true,
      delete: true,
      recovery: false,
      extend: false,
    },
  };

  constructor(private readonly http = new ProviderHttpClient()) {}

  async createMailbox(_: CreateMailboxRequest) {
    const domainResponse = await this.http.request(`${this.baseUrl}/domains?page=1`);
    const domains = (await domainResponse.json()) as DomainListResponse;
    const domain = domains['hydra:member'][0]?.domain;

    if (!domain) {
      throw new Error('Provider returned no available domains');
    }

    const local = `tma${randomBytes(6).toString('hex')}`;
    const address = `${local}@${domain}`;
    const password = randomBytes(12).toString('hex');

    const accountResponse = await this.http.request(`${this.baseUrl}/accounts`, {
      method: 'POST',
      body: JSON.stringify({ address, password }),
    });
    const account = (await accountResponse.json()) as AccountResponse;

    const tokenResponse = await this.http.request(`${this.baseUrl}/token`, {
      method: 'POST',
      body: JSON.stringify({ address, password }),
    });
    const token = (await tokenResponse.json()) as TokenResponse;

    return {
      mailbox: {
        providerMailboxRef: account.id,
        address: account.address,
        expiresAt: null,
      },
      session: {
        accountId: account.id,
        address: account.address,
        password,
        accessToken: token.token,
      },
    };
  }

  async getMailbox(session: ProviderSessionState) {
    return {
      providerMailboxRef: session.accountId!,
      address: session.address!,
      expiresAt: null,
    };
  }

  async listMessages(session: ProviderSessionState): Promise<ProviderMessageSummary[]> {
    const response = await this.http.request(`${this.baseUrl}/messages?page=1`, {
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
    });
    const payload = (await response.json()) as MessageListResponse;

    return payload['hydra:member'].map((item) => ({
      providerMessageRef: item.id,
      fromAddress: item.from?.address ?? null,
      subject: item.subject ?? null,
      receivedAt: item.createdAt ?? null,
    }));
  }

  async getMessage(
    session: ProviderSessionState,
    providerMessageRef: string,
  ): Promise<ProviderMessageDetail> {
    const response = await this.http.request(`${this.baseUrl}/messages/${providerMessageRef}`, {
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
    });
    const item = (await response.json()) as MessageDetailResponse;

    return {
      providerMessageRef: item.id,
      fromAddress: item.from?.address ?? null,
      subject: item.subject ?? null,
      receivedAt: item.createdAt ?? null,
      textBody: item.text ?? null,
      htmlBody: item.html?.[0] ?? null,
    };
  }

  async deleteMailbox(_: ProviderSessionState): Promise<void> {
    return;
  }
}
