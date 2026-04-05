import type {
  CreateMailboxRequest,
  ProviderDescriptor,
  ProviderMailbox,
  ProviderMessageDetail,
  ProviderMessageSummary,
  ProviderSessionState,
} from './provider.types.js';

export interface DisposableMailProvider {
  readonly descriptor: ProviderDescriptor;
  createMailbox(input: CreateMailboxRequest): Promise<{
    mailbox: ProviderMailbox;
    session: ProviderSessionState;
  }>;
  getMailbox(session: ProviderSessionState): Promise<ProviderMailbox>;
  listMessages(session: ProviderSessionState): Promise<ProviderMessageSummary[]>;
  getMessage(
    session: ProviderSessionState,
    providerMessageRef: string,
  ): Promise<ProviderMessageDetail>;
  deleteMailbox(session: ProviderSessionState): Promise<void>;
}
