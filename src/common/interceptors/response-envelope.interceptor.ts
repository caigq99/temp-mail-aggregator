import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

type ResponseEnvelope<T> = {
  data: T;
  meta: null;
};

function isResponseEnvelope(value: unknown): value is ResponseEnvelope<unknown> {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  return 'data' in value && 'meta' in value;
}

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T, ResponseEnvelope<T>>
{
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ResponseEnvelope<T>> {
    return next.handle().pipe(
      map((data) => {
        if (isResponseEnvelope(data)) {
          return data as ResponseEnvelope<T>;
        }

        return {
          data,
          meta: null,
        };
      }),
    );
  }
}
