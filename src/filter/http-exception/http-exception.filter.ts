import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

import { Logger } from '../../utils/log4js.js';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    // getResponse() gives the body Nest would have sent: a string, or an
    // object with `message` and `error`.
    const body = exception.getResponse();
    const details = typeof body === 'string' ? {} : (body as { message?: string; error?: string });
    const message = typeof body === 'string' ? body : (details.message ?? exception.message);
    const error = typeof body === 'string' ? exception.name : (details.error ?? exception.name);

    const logFormat = ` <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
    Request original url: ${request.originalUrl}
    Method: ${request.method}
    IP: ${request.ip}
    Status code: ${status}
    Response: ${exception.toString()} \n  <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<
    `;
    // Same levels as the logger middleware: 5xx is an error, 4xx a warning.
    if (status >= 500) {
      Logger.error(logFormat);
    } else {
      Logger.warn(logFormat);
    }

    response.status(status).json({
      statusCode: status,
      error,
      // A 5xx can carry internal details in its message: the client gets a
      // generic one, the log above has the real thing.
      message: status >= 500 ? 'Internal Server Error' : message,
      msg: status >= 500 ? 'Service Error' : 'Client Error',
    });
  }
}
