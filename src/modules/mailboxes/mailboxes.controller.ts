import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../auth/api-key.guard.js';
import { CreateMailboxDto } from './dto/create-mailbox.dto.js';
import { MailboxesService } from './mailboxes.service.js';

type RequestWithAuth = {
  auth: {
    apiKeyId: string;
    tenantId: string;
  };
};

@ApiTags('mailboxes')
@ApiSecurity('api-key')
@UseGuards(ApiKeyGuard)
@Controller('mailboxes')
export class MailboxesController {
  constructor(private readonly mailboxesService: MailboxesService) {}

  @Post()
  create(@Req() req: RequestWithAuth, @Body() dto: CreateMailboxDto) {
    return this.mailboxesService.create(req.auth.tenantId, dto);
  }

  @Get()
  list(@Req() req: RequestWithAuth) {
    return this.mailboxesService.list(req.auth.tenantId);
  }

  @Get(':id')
  get(@Req() req: RequestWithAuth, @Param('id') id: string) {
    return this.mailboxesService.get(req.auth.tenantId, id);
  }

  @Delete(':id')
  remove(@Req() req: RequestWithAuth, @Param('id') id: string) {
    return this.mailboxesService.remove(req.auth.tenantId, id);
  }
}
