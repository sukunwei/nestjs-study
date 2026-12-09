import { useSessionStore } from '../stores/session.js';
import type { ApiResult } from './types.js';

/** Where the API lives. The dev server proxies this path to the backend. */
export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/nest-zero-to-one';

/** A request that did not answer with what was asked for. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
}

/** The message the API answered with, whichever shape it used. */
function messageOf(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const body = payload as { message?: unknown; msg?: unknown };
  if (typeof body.message === 'string' && body.message) return body.message;
  if (typeof body.msg === 'string' && body.msg) return body.msg;
  return undefined;
}

function parseBody(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Ask the API something, and get either the value it answered with or a
 * failure carrying the message it answered with.
 *
 * This is the only place that knows the two shapes the API uses: the business
 * answers `{ code, data, msg }` and the exceptions
 * `{ statusCode, error, message, msg }`.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  const { token, signOut } = useSessionStore.getState();

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('无法连接服务器，请确认后端是否在运行');
  }

  const payload = parseBody(await response.text());

  if (!response.ok) {
    // A 401 means the session is gone, or it was pushed out by a sign-in
    // somewhere else. Either way this console's session is over.
    if (response.status === 401) {
      signOut();
      throw new ApiError(messageOf(payload) ?? '登录状态已失效，请重新登录', 401);
    }
    throw new ApiError(messageOf(payload) ?? `请求失败（${response.status}）`, response.status);
  }

  // The user list answers with a bare array, not the usual envelope.
  if (Array.isArray(payload)) {
    return payload as T;
  }

  const result = payload as ApiResult<T> | undefined;
  if (result && typeof result.code === 'number' && result.code !== 200) {
    throw new ApiError(result.msg ?? '请求失败', response.status);
  }

  return result?.data as T;
}
