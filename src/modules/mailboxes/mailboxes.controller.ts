import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { MailboxesService } from './mailboxes.service.js';

type RequestWithAuth = {
  auth: {
    tenantId: string;
  };
};

@ApiTags('mailboxes')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('mailboxes')
export class MailboxesController {
  constructor(private readonly mailboxesService: MailboxesService) {}

  @Get()
  list(@Req() req: RequestWithAuth) {
    return this.mailboxesService.list(req.auth.tenantId);
  }
}
