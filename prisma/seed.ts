import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { hashApiKey } from '../src/common/crypto/api-key-hash.js';

const prisma = new PrismaClient();

async function main() {
  const tenantId = 'devtenant000000000000000000';
  const tenant = await prisma.tenant.upsert({
    where: { id: tenantId },
    update: {},
    create: {
      id: tenantId,
      name: 'Development Tenant',
      status: 'ACTIVE',
      planCode: 'phase1-dev',
    },
  });

  const rawKey = `tma_${randomBytes(24).toString('hex')}`;
  const pepper = process.env.API_KEY_HASH_PEPPER ?? 'replace-with-a-long-random-string';

  await prisma.apiKey.create({
    data: {
      tenantId: tenant.id,
      name: 'default-dev-key',
      keyPrefix: rawKey.slice(0, 12),
      keyHash: hashApiKey(rawKey, pepper),
      status: 'ACTIVE',
    },
  });

  console.log(JSON.stringify({ tenantId: tenant.id, apiKey: rawKey }, null, 2));
}

main().finally(async () => prisma.$disconnect());
