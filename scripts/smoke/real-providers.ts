import { MailGwProvider } from '../../src/modules/providers/adapters/mail-gw.provider.js';
import { MailTmProvider } from '../../src/modules/providers/adapters/mail-tm.provider.js';

async function main() {
  if (process.env.RUN_REAL_PROVIDER_SMOKE !== '1') {
    console.log('Skipping live provider smoke checks');
    return;
  }

  const providers = [MailTmProvider, MailGwProvider];

  for (const Provider of providers) {
    const provider = new Provider();

    try {
      const created = await provider.createMailbox({});
      const messages = await provider.listMessages(created.session);
      console.log(
        JSON.stringify(
          {
            provider: provider.descriptor.code,
            status: 'ok',
            address: created.mailbox.address,
            messageCount: messages.length,
          },
          null,
          2,
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';

      console.log(
        JSON.stringify(
          {
            provider: provider.descriptor.code,
            status: 'error',
            error: message,
          },
          null,
          2,
        ),
      );
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
