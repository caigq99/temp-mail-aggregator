import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/main.js';

describe('Providers (e2e)', () => {
  let app: INestApplication;
  let apiKey: string;

  beforeAll(async () => {
    apiKey = process.env.TEST_API_KEY as string;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects provider listing without X-API-Key', async () => {
    const response = await request(app.getHttpServer()).get('/v1/providers');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_INVALID_API_KEY');
  });

  it('returns supported providers through the public API', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/providers')
      .set('X-API-Key', apiKey);

    expect(response.status).toBe(200);
    expect(response.body.data.map((item: { code: string }) => item.code)).toEqual(
      expect.arrayContaining(['mail-tm', 'mail-gw']),
    );
    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        code: expect.any(String),
        displayName: expect.any(String),
        status: expect.any(String),
        capabilities: expect.any(Object),
        isDefaultCandidate: expect.any(Boolean),
      }),
    );
  });
});
