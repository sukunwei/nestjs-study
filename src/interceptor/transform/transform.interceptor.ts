import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { Logger } from '../../utils/log4js.js';

/** The fields that must never reach a log file. */
const REDACTED_FIELDS = new Set(['token', 'passwd', 'passwdSalt', 'password', 'repassword']);

/** Copy the value, replacing the sensitive fields with '***'. */
function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        REDACTED_FIELDS.has(key) ? '***' : redact(entry),
      ]),
    );
  }
  return value;
}

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // The request of the current context: getArgByIndex(1) is the Express
    // response, and .req on it is the request. That works, but it is not how
    // you get the request in Nest.
    const req =
      context.getType() === 'http' ? context.switchToHttp().getRequest<Request>() : undefined;

    return next.handle().pipe(
      map((data: unknown) => {
        const logFormat = ` <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
    Request original url: ${req?.originalUrl ?? '-'}
    Method: ${req?.method ?? '-'}
    IP: ${req?.ip ?? '-'}
    User: ${JSON.stringify(req?.user ?? null)}
    Response data:\n ${JSON.stringify(redact(data))}
    <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<`;
        // The Logger of this project has static methods only: an instance
        // would not have them.
        Logger.info(logFormat);
        Logger.access(logFormat);
        return data;
      }),
    );
  }
}
