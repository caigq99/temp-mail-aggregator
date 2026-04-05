import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/main.js';

describe('Auth + readiness (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /ready returns database readiness', async () => {
    const response = await request(app.getHttpServer()).get('/ready');
    expect(response.status).toBe(200);
    expect(response.body.data.ok).toBe(true);
    expect(response.body.data.database).toBe('up');
  });

  it('GET /v1/mailboxes rejects requests without X-API-Key', async () => {
    const response = await request(app.getHttpServer()).get('/v1/mailboxes');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_INVALID_API_KEY');
  });
});
