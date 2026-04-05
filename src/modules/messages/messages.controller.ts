import { Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { SyncService } from '../sync/sync.service.js';
import { MessagesService } from './messages.service.js';

type RequestWithAuth = {
  auth: {
    tenantId: string;
  };
};

@ApiTags('messages')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller()
export class MessagesController {
  constructor(
    private readonly syncService: SyncService,
    private readonly messagesService: MessagesService,
  ) {}

  @Post('mailboxes/:id/sync')
  @HttpCode(200)
  syncMailbox(@Req() req: RequestWithAuth, @Param('id') mailboxId: string) {
    return this.syncService.syncMailbox(req.auth.tenantId, mailboxId);
  }

  @Get('mailboxes/:id/messages')
  listMailboxMessages(@Req() req: RequestWithAuth, @Param('id') mailboxId: string) {
    return this.messagesService.listMailboxMessages(req.auth.tenantId, mailboxId);
  }

  @Get('messages/:id')
  getMessage(@Req() req: RequestWithAuth, @Param('id') messageId: string) {
    return this.messagesService.getMessage(req.auth.tenantId, messageId);
  }
}
