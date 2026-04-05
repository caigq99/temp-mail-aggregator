import { Injectable } from '@nestjs/common';
import { MailTmProvider } from './mail-tm.provider.js';

@Injectable()
export class MailGwProvider extends MailTmProvider {
  protected override readonly baseUrl = 'https://api.mail.gw';

  override readonly descriptor = {
    code: 'mail-gw',
    displayName: 'Mail.gw',
    status: 'healthy' as const,
    priority: 10,
    capabilities: {
      create: true,
      sync: true,
      delete: true,
      recovery: false,
      extend: false,
    },
  };
}
