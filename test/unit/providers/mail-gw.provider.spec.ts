import { jest } from '@jest/globals';
import { ProviderHttpClient } from '../../../src/modules/providers/http/provider-http.client.js';
import { MailGwProvider } from '../../../src/modules/providers/adapters/mail-gw.provider.js';

describe('MailGwProvider', () => {
  it('maps provider messages into the unified detail shape', async () => {
    const mockFetch = jest.fn() as jest.MockedFunction<typeof fetch>;
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'msg_1',
          from: { address: 'sender@example.test' },
          subject: 'Hello',
          createdAt: '2026-04-05T00:00:00.000Z',
          text: 'plain body',
          html: ['<p>plain body</p>'],
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const provider = new MailGwProvider(new ProviderHttpClient(mockFetch as typeof fetch));
    const result = await provider.getMessage({ accessToken: 'token' }, 'msg_1');

    expect(result).toEqual({
      providerMessageRef: 'msg_1',
      fromAddress: 'sender@example.test',
      subject: 'Hello',
      receivedAt: '2026-04-05T00:00:00.000Z',
      textBody: 'plain body',
      htmlBody: '<p>plain body</p>',
    });
  });
});
