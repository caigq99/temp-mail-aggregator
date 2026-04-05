import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

type ErrorPayload = {
  code: string;
  message: string;
  details?: unknown;
  path: string;
  timestamp: string;
};

type HttpResponseLike = {
  status: (code: number) => {
    json: (body: unknown) => void;
  };
};

type HttpRequestLike = {
  url: string;
};

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpResponseLike>();
    const request = ctx.getRequest<HttpRequestLike>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    response.status(status).json({
      data: null,
      error: this.buildErrorPayload(exception, request.url),
      meta: null,
    });
  }

  private buildErrorPayload(exception: unknown, path: string): ErrorPayload {
    const timestamp = new Date().toISOString();

    if (exception instanceof HttpException) {
      const payload = exception.getResponse();

      if (typeof payload === 'string') {
        return {
          code: this.getCode(exception.getStatus()),
          message: payload,
          path,
          timestamp,
        };
      }

      if (payload && typeof payload === 'object') {
        const responsePayload = payload as {
          code?: string;
          error?: string;
          message?: string | string[];
        };

        return {
          code: responsePayload.code ?? this.getCode(exception.getStatus()),
          message: Array.isArray(responsePayload.message)
            ? responsePayload.message.join(', ')
            : responsePayload.message ?? responsePayload.error ?? 'Request failed',
          details: payload,
          path,
          timestamp,
        };
      }
    }

    return {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      path,
      timestamp,
    };
  }

  private getCode(status: number): string {
    const fallback = HttpStatus[status] ?? 'UNKNOWN_ERROR';
    return fallback.toString();
  }
}
