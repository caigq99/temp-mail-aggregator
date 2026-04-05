import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const TenantContext = createParamDecorator((_: never, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<{ auth?: { apiKeyId: string; tenantId: string } }>();
  return request.auth ?? null;
});
