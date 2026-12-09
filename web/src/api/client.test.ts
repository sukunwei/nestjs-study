import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, request } from './client.js';
import { useSessionStore } from '../stores/session.js';
import { clearSession } from '../test/render.js';
import { tokenForRole } from '../test/helpers.js';

/** Answer the next request with this. */
function answerWith(body: unknown, status = 200): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
    }),
  );
}

describe('the API client', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the token of the session', async () => {
    useSessionStore.getState().signIn(tokenForRole(3));
    answerWith({ code: 200, data: [], msg: 'Success' });

    await request('/user');

    const [, options] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer ' + useSessionStore.getState().token);
  });

  it('sends no token when there is no session', async () => {
    answerWith({ code: 200, data: [], msg: 'Success' });

    await request('/user');

    const [, options] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });

  it('turns a business answer into the data', async () => {
    answerWith({ code: 200, data: { token: 'a.jwt.token' }, msg: '登录成功' });

    await expect(request<{ token: string }>('/user/login')).resolves.toEqual({
      token: 'a.jwt.token',
    });
  });

  it('turns a bare array into the list it holds', async () => {
    // The user list answers with an array, not with the usual envelope.
    answerWith([{ userId: 1, accountName: 'test' }]);

    await expect(request('/user')).resolves.toEqual([{ userId: 1, accountName: 'test' }]);
  });

  it('turns a business refusal into a failure carrying its message', async () => {
    answerWith({ code: 600, msg: '查无此人' });

    await expect(request('/user/find-one')).rejects.toThrow('查无此人');
  });

  it('turns an exception answer into a failure carrying its message', async () => {
    answerWith({ statusCode: 400, error: 'Bad Request', message: 'Validation failed', msg: 'Client Error' }, 400);

    await expect(request('/user/find-one')).rejects.toThrow('Validation failed');
  });

  it('says the server could not be reached when the request never answered', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    await expect(request('/user')).rejects.toThrow('无法连接服务器');
  });

  it('ends the session when the API says it was pushed out', async () => {
    useSessionStore.getState().signIn(tokenForRole(3));
    answerWith(
      { statusCode: 401, error: 'Unauthorized', message: '您的账号在其他地方登录，请重新登录', msg: 'Client Error' },
      401,
    );

    await expect(request('/user')).rejects.toThrow('您的账号在其他地方登录，请重新登录');
    expect(useSessionStore.getState().token).toBeNull();
    expect(useSessionStore.getState().user).toBeNull();
  });

  it('ends the session when the API says it is gone', async () => {
    useSessionStore.getState().signIn(tokenForRole(3));
    answerWith({ statusCode: 401, error: 'Unauthorized', message: 'Unauthorized', msg: 'Client Error' }, 401);

    await expect(request('/user')).rejects.toBeInstanceOf(ApiError);
    expect(useSessionStore.getState().token).toBeNull();
  });

  it('leaves the session alone for any other failure', async () => {
    useSessionStore.getState().signIn(tokenForRole(3));
    answerWith({ statusCode: 500, error: 'Internal Server Error', message: 'boom', msg: 'Service Error' }, 500);

    await expect(request('/user')).rejects.toThrow('boom');
    expect(useSessionStore.getState().token).not.toBeNull();
  });
});
