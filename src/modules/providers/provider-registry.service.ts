import { Injectable, NotFoundException } from '@nestjs/common';
import type { DisposableMailProvider } from './contracts/disposable-mail-provider.interface.js';

@Injectable()
export class ProviderRegistryService {
  private readonly providers = new Map<string, DisposableMailProvider>();

  register(provider: DisposableMailProvider): void {
    this.providers.set(provider.descriptor.code, provider);
  }

  list(): DisposableMailProvider[] {
    return [...this.providers.values()];
  }

  require(code: string): DisposableMailProvider {
    const provider = this.providers.get(code);
    if (!provider) {
      throw new NotFoundException({ code: 'PROVIDER_NOT_FOUND', message: 'Provider not found' });
    }
    return provider;
  }
}
