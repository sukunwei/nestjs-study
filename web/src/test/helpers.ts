/** Helpers for the console's own tests. */

import { vi } from 'vitest';

/** Answer each path with its own body. */
export function answerWithRoutes(routes: Record<string, unknown>): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const path = Object.keys(routes).find((known) => String(url).endsWith(known));
      const body = path ? routes[path] : { code: 200, data: {}, msg: 'Success' };
      return Promise.resolve({
        ok: true,
        status: 200,
        text: () => Promise.resolve(JSON.stringify(body)),
      });
    }),
  );
}

function base64Url(value: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * A token that looks like the ones the API signs.
 *
 * The console only ever decodes the payload, so the signature does not have
 * to be a real one.
 */
export function makeToken(payload: Record<string, unknown>): string {
  const header = base64Url({ alg: 'HS256', typ: 'JWT' });
  const body = base64Url(payload);
  return `${header}.${body}.signature`;
}

/** The token of a person with this role. */
export function tokenForRole(role: number, username = 'test'): string {
  return makeToken({ sub: 1, username, realName: '测试账号', role, iat: 1, exp: 2 });
}
