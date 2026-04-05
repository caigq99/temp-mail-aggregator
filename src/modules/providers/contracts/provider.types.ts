export type ProviderCapabilitySet = {
  create: boolean;
  sync: boolean;
  delete: boolean;
  recovery: boolean;
  extend: boolean;
};

export type ProviderDescriptor = {
  code: string;
  displayName: string;
  status: 'healthy' | 'degraded' | 'down';
  priority: number;
  capabilities: ProviderCapabilitySet;
};

export type CreateMailboxRequest = {
  provider?: string;
};

export type ProviderSessionState = {
  accessToken?: string;
  accountId?: string;
  address?: string;
  password?: string;
  cursor?: string;
};

export type ProviderMailbox = {
  providerMailboxRef: string;
  address: string;
  expiresAt: string | null;
  metadata?: Record<string, unknown>;
};

export type ProviderMessageSummary = {
  providerMessageRef: string;
  subject: string | null;
  fromAddress: string | null;
  receivedAt: string | null;
};

export type ProviderMessageDetail = ProviderMessageSummary & {
  textBody: string | null;
  htmlBody: string | null;
  headers?: Record<string, string>;
};
