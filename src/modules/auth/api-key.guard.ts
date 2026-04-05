import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ApiKeysService } from '../api-keys/api-keys.service.js';

type RequestWithAuth = {
  header: (name: string) => string | undefined;
  auth?: {
    apiKeyId: string;
    tenantId: string;
  };
};

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const rawKey = request.header('X-API-Key');

    if (!rawKey) {
      throw new UnauthorizedException({
        code: 'AUTH_INVALID_API_KEY',
        message: 'Missing X-API-Key header',
      });
    }

    const auth = await this.apiKeysService.authenticate(rawKey);
    if (!auth) {
      throw new UnauthorizedException({
        code: 'AUTH_INVALID_API_KEY',
        message: 'Invalid API key',
      });
    }

    request.auth = auth;
    return true;
  }
}
