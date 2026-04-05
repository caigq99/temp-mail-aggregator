import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { CreateMailboxRequest, ProviderDescriptor } from './contracts/provider.types.js';

@Injectable()
export class ProviderRouterService {
  select<T extends ProviderDescriptor>(providers: T[], input: CreateMailboxRequest): T {
    if (input.provider) {
      const explicit = providers.find((item) => item.code === input.provider);
      if (!explicit) {
        throw new NotFoundException({ code: 'PROVIDER_NOT_FOUND', message: 'Provider not found' });
      }
      if (explicit.status === 'down') {
        throw new ServiceUnavailableException({
          code: 'PROVIDER_UNAVAILABLE',
          message: 'Requested provider is unavailable',
        });
      }
      return explicit;
    }

    const candidate = [...providers]
      .filter((item) => item.status !== 'down' && item.capabilities.create)
      .sort((a, b) => b.priority - a.priority)[0];

    if (!candidate) {
      throw new ServiceUnavailableException({
        code: 'PROVIDER_UNAVAILABLE',
        message: 'No provider available for mailbox creation',
      });
    }

    return candidate;
  }
}
