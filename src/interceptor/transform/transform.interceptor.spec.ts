import { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';

import { Logger } from '../../utils/log4js.js';
import { TransformInterceptor } from './transform.interceptor.js';

describe('TransformInterceptor', () => {
  let interceptor: TransformInterceptor;

  const info = vi.spyOn(Logger, 'info').mockImplementation(() => {});
  const access = vi.spyOn(Logger, 'access').mockImplementation(() => {});

  const request = {
    originalUrl: '/nest-zero-to-one/user/login',
    method: 'POST',
    ip: '127.0.0.1',
    user: { userId: 1, username: 'Kid' },
  };

  function contextFor(req: unknown) {
    return {
      getType: () => 'http',
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
  }

  function handlerFor(data: unknown): CallHandler {
    return { handle: () => of(data) } as CallHandler;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    interceptor = new TransformInterceptor();
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('returns the response unchanged', async () => {
    const data = { code: 200, msg: 'Success' };

    const result = await firstValueFrom(
      interceptor.intercept(contextFor(request), handlerFor(data)),
    );

    expect(result).toBe(data);
  });

  it('logs the request and the response', async () => {
    await firstValueFrom(interceptor.intercept(contextFor(request), handlerFor({ code: 200 })));

    expect(info).toHaveBeenCalled();
    expect(access).toHaveBeenCalled();
    const logged = info.mock.calls[0][0] as string;
    expect(logged).toContain('/nest-zero-to-one/user/login');
    expect(logged).toContain('POST');
    expect(logged).toContain('127.0.0.1');
  });

  it('never writes a token to the log', async () => {
    const data = { code: 200, data: { token: 'a.jwt.token' } };

    await firstValueFrom(interceptor.intercept(contextFor(request), handlerFor(data)));

    const logged = info.mock.calls[0][0] as string;
    expect(logged).not.toContain('a.jwt.token');
    expect(logged).toContain('***');
  });

  it('never writes a password to the log', async () => {
    const data = { accountName: 'Kid', passwd: 'hash', passwdSalt: 'salt' };

    await firstValueFrom(interceptor.intercept(contextFor(request), handlerFor(data)));

    const logged = info.mock.calls[0][0] as string;
    expect(logged).not.toContain('hash');
    expect(logged).not.toContain('salt');
  });

  it('logs a response that has no data field', async () => {
    const data = [{ userId: 1 }];

    await firstValueFrom(interceptor.intercept(contextFor(request), handlerFor(data)));

    const logged = info.mock.calls[0][0] as string;
    expect(logged).toContain('userId');
  });
});
