import { create } from 'zustand';

/**
 * The roles the backend knows.
 *
 * 0-超级管理员 | 1-管理员 | 2-开发&测试&运营 | 3-普通用户（只能查看）
 * The smaller the number, the more rights the role has.
 */
export const Role = {
  SuperAdmin: 0,
  Admin: 1,
  Developer: 2,
  ReadOnly: 3,
} as const;

/** The name of each role, as the backend spells it. */
export const ROLE_NAMES: Record<number, string> = {
  [Role.SuperAdmin]: '超级管理员',
  [Role.Admin]: '管理员',
  [Role.Developer]: '开发&测试&运营',
  [Role.ReadOnly]: '普通用户',
};

/** What the console knows about the person who is signed in. */
export interface SessionUser {
  userId: number;
  username: string;
  realName: string;
  role: number;
}

/** The name of a role, or a word for one the console does not know. */
export function roleName(role: number | null | undefined): string {
  if (typeof role !== 'number') return '未登录';
  return ROLE_NAMES[role] ?? '未知角色';
}

const STORAGE_KEY = 'nest-zero-to-one.token';

function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // The browser may refuse to store it. The session then lasts until the
    // page is closed.
  }
}

/** Decode a base64url value, the way a JWT carries its payload. */
function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  // The payload holds UTF-8, and atob answers with a string of bytes: it has
  // to be decoded before it can be read.
  const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Read what the token says about the person.
 *
 * Decoding is not verifying: the API is the one that checks the signature.
 * The console reads the payload to decide what to draw.
 */
export function decodeToken(token: string | null | undefined): SessionUser | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const data = JSON.parse(decodeBase64Url(payload)) as {
      sub?: number;
      username?: string;
      realName?: string;
      role?: number;
    };
    if (typeof data.sub !== 'number' || typeof data.role !== 'number') return null;
    return {
      userId: data.sub,
      username: data.username ?? '',
      realName: data.realName ?? '',
      role: data.role,
    };
  } catch {
    return null;
  }
}

export interface SessionState {
  token: string | null;
  user: SessionUser | null;
  /** Keep the token of a sign-in. */
  signIn: (token: string) => void;
  /** Forget the token. */
  signOut: () => void;
}

const storedToken = readStoredToken();

export const useSessionStore = create<SessionState>((set) => ({
  token: storedToken,
  user: decodeToken(storedToken),
  signIn: (token: string) => {
    writeStoredToken(token);
    set({ token, user: decodeToken(token) });
  },
  signOut: () => {
    writeStoredToken(null);
    set({ token: null, user: null });
  },
}));
