import { Request, Response } from 'express';

import { Logger } from '../../utils/log4js.js';
import { LoggerMiddleware } from './logger.middleware.js';

describe('LoggerMiddleware', () => {
  let middleware: LoggerMiddleware;

  const error = vi.spyOn(Logger, 'error').mockImplementation(() => {});
  const warn = vi.spyOn(Logger, 'warn').mockImplementation(() => {});
  const access = vi.spyOn(Logger, 'access').mockImplementation(() => {});
  const log = vi.spyOn(Logger, 'log').mockImplementation(() => {});

  const request = {
    method: 'GET',
    originalUrl: '/nest-zero-to-one/user',
    ip: '127.0.0.1',
  } as unknown as Request;

  /** A response whose status code is only known once the handler has run. */
  function fakeResponse() {
    const handlers: Record<string, () => void> = {};
    const res = {
      statusCode: 200,
      on(event: string, handler: () => void) {
        handlers[event] = handler;
        return res;
      },
      finish() {
        handlers['finish']?.();
      },
    };
    return res as unknown as Response & { finish: () => void };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    middleware = new LoggerMiddleware();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('logs a successful request as an access log', () => {
    const res = fakeResponse();

    middleware.use(request, res, () => {
      res.statusCode = 200;
    });
    res.finish();

    expect(access).toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('reads the status code when the response is finished, not before', () => {
    const res = fakeResponse();

    // The handler sets the status code after the middleware has run.
    middleware.use(request, res, () => {
      res.statusCode = 500;
    });
    res.finish();

    expect(error).toHaveBeenCalled();
    expect(access).not.toHaveBeenCalled();
  });

  it('logs a 4xx as a warning', () => {
    const res = fakeResponse();

    middleware.use(request, res, () => {
      res.statusCode = 404;
    });
    res.finish();

    expect(warn).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
