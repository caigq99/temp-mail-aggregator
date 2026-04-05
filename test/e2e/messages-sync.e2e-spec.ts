import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/main.js';
import { PrismaService } from '../../src/modules/prisma/prisma.service.js';
import { ProviderCatalogService } from '../../src/modules/providers/provider-catalog.service.js';
import { ProviderRegistryService } from '../../src/modules/providers/provider-registry.service.js';
import { FakeDisposableMailProvider } from '../support/fake-disposable-mail.provider.js';

describe('Sync + messages (e2e)', () => {
  let app: INestApplication;
  let apiKey: string;

  beforeAll(async () => {
    apiKey = process.env.TEST_API_KEY as string;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    const registry = app.get(ProviderRegistryService);
    registry.register(new FakeDisposableMailProvider());

    const catalog = app.get(ProviderCatalogService);
    await catalog.syncProviders();

    const prisma = app.get(PrismaService);
    const tenantId = 'devtenant000000000000000000';
    await prisma.messageBody.deleteMany({
      where: {
        message: {
          tenantId,
        },
      },
    });
    await prisma.message.deleteMany({ where: { tenantId } });
    await prisma.syncJob.deleteMany({
      where: {
        mailbox: {
          tenantId,
        },
      },
    });
    await prisma.providerSession.deleteMany({
      where: {
        mailbox: {
          tenantId,
        },
      },
    });
    await prisma.mailbox.deleteMany({ where: { tenantId } });
  });

  afterAll(async () => {
    await app.close();
  });

  it('syncs a mailbox idempotently and exposes unified message reads', async () => {
    const create = await request(app.getHttpServer())
      .post('/v1/mailboxes')
      .set('X-API-Key', apiKey)
      .send({ provider: 'fake' });

    const mailboxId = create.body.data.id;

    const syncOne = await request(app.getHttpServer())
      .post(`/v1/mailboxes/${mailboxId}/sync`)
      .set('X-API-Key', apiKey);
    expect(syncOne.status).toBe(200);
    expect(syncOne.body.data.inserted).toBe(1);

    const syncTwo = await request(app.getHttpServer())
      .post(`/v1/mailboxes/${mailboxId}/sync`)
      .set('X-API-Key', apiKey);
    expect(syncTwo.status).toBe(200);
    expect(syncTwo.body.data.inserted).toBe(0);

    const list = await request(app.getHttpServer())
      .get(`/v1/mailboxes/${mailboxId}/messages`)
      .set('X-API-Key', apiKey);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const messageId = list.body.data[0].id;
    const detail = await request(app.getHttpServer())
      .get(`/v1/messages/${messageId}`)
      .set('X-API-Key', apiKey);
    expect(detail.status).toBe(200);
    expect(detail.body.data.textBody).toContain('verification code');
  });
});
