import { jest } from '@jest/globals';
import { ProviderHttpClient } from '../../../src/modules/providers/http/provider-http.client.js';
import { MailTmProvider } from '../../../src/modules/providers/adapters/mail-tm.provider.js';

describe('MailTmProvider', () => {
  it('creates an account, obtains a token, and returns a mailbox session', async () => {
    const mockFetch = jest.fn() as jest.MockedFunction<typeof fetch>;
    mockFetch
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ 'hydra:member': [{ domain: 'foo.bar' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ address: 'alpha@foo.bar', id: 'acc_1' }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'token_1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));

    const provider = new MailTmProvider(new ProviderHttpClient(mockFetch as typeof fetch));
    const result = await provider.createMailbox({});

    expect(result.mailbox.address).toBe('alpha@foo.bar');
    expect(result.mailbox.providerMailboxRef).toBe('acc_1');
    expect(result.session.accessToken).toBe('token_1');
    expect(result.session.accountId).toBe('acc_1');
  });
});
