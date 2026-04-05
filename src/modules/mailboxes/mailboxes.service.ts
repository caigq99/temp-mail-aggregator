import { Injectable } from '@nestjs/common';

@Injectable()
export class MailboxesService {
  async list(_: string): Promise<never[]> {
    return [];
  }
}
