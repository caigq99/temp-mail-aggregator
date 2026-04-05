import { ProviderRouterService } from '../../../src/modules/providers/provider-router.service.js';

const providers = [
  {
    code: 'mail-tm',
    status: 'healthy',
    priority: 20,
    capabilities: { create: true, sync: true },
  },
  {
    code: 'mail-gw',
    status: 'healthy',
    priority: 10,
    capabilities: { create: true, sync: true },
  },
];

describe('ProviderRouterService', () => {
  it('selects the explicit provider when it is enabled', () => {
    const router = new ProviderRouterService();
    const selected = router.select(providers as never, { provider: 'mail-gw' });
    expect(selected.code).toBe('mail-gw');
  });

  it('selects the highest priority healthy provider when request omits provider', () => {
    const router = new ProviderRouterService();
    const selected = router.select(providers as never, {});
    expect(selected.code).toBe('mail-tm');
  });
});
