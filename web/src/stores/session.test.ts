import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Action, can } from '../auth/permissions.js';
import { decodeToken, roleName, Role, useSessionStore } from './session.js';
import { clearSession } from '../test/render.js';
import { makeToken, tokenForRole } from '../test/helpers.js';

describe('the session store', () => {
  beforeEach(() => {
    clearSession();
  });

  it('keeps the token of a sign-in', () => {
    const token = tokenForRole(Role.Admin);

    useSessionStore.getState().signIn(token);

    expect(useSessionStore.getState().token).toBe(token);
    expect(window.localStorage.getItem('nest-zero-to-one.token')).toBe(token);
  });

  it('restores the token on a reload', async () => {
    const token = tokenForRole(Role.Admin);
    window.localStorage.setItem('nest-zero-to-one.token', token);

    // A reload: the module is loaded again, and the store reads what was kept.
    vi.resetModules();
    const { useSessionStore: reloaded } = await import('./session.js');

    expect(reloaded.getState().token).toBe(token);
    expect(reloaded.getState().user?.role).toBe(Role.Admin);
  });

  it('decodes what the token says about the person', () => {
    const token = tokenForRole(Role.Developer, 'koa2');

    useSessionStore.getState().signIn(token);

    expect(useSessionStore.getState().user).toEqual({
      userId: 1,
      username: 'koa2',
      realName: '测试账号',
      role: Role.Developer,
    });
  });

  it('reads a name that is not plain ASCII out of the token', () => {
    const token = makeToken({ sub: 7, username: 'koa2', realName: '测试账号', role: 2 });

    expect(decodeToken(token)?.realName).toBe('测试账号');
  });

  it('has no user without a token', () => {
    expect(decodeToken(null)).toBeNull();
    expect(decodeToken('not-a-token')).toBeNull();
    expect(decodeToken('a.b')).toBeNull();
  });

  it('forgets the token when the person signs out', () => {
    useSessionStore.getState().signIn(tokenForRole(Role.Admin));

    useSessionStore.getState().signOut();

    expect(useSessionStore.getState().token).toBeNull();
    expect(useSessionStore.getState().user).toBeNull();
    expect(window.localStorage.getItem('nest-zero-to-one.token')).toBeNull();
  });

  it('names every role it knows', () => {
    expect(roleName(Role.SuperAdmin)).toBe('超级管理员');
    expect(roleName(Role.Admin)).toBe('管理员');
    expect(roleName(Role.Developer)).toBe('开发&测试&运营');
    expect(roleName(Role.ReadOnly)).toBe('普通用户');
    expect(roleName(9)).toBe('未知角色');
    expect(roleName(null)).toBe('未登录');
  });
});

describe('the actions the console offers', () => {
  it('offers a read-only user nothing that writes', () => {
    expect(can(Role.ReadOnly, Action.Read)).toBe(true);
    expect(can(Role.ReadOnly, Action.Create)).toBe(false);
    expect(can(Role.ReadOnly, Action.Update)).toBe(false);
    expect(can(Role.ReadOnly, Action.Delete)).toBe(false);
  });

  it('offers a developer everything but the removal', () => {
    expect(can(Role.Developer, Action.Read)).toBe(true);
    expect(can(Role.Developer, Action.Create)).toBe(true);
    expect(can(Role.Developer, Action.Update)).toBe(true);
    expect(can(Role.Developer, Action.Delete)).toBe(false);
  });

  it('offers an administrator everything', () => {
    expect(can(Role.Admin, Action.Read)).toBe(true);
    expect(can(Role.Admin, Action.Create)).toBe(true);
    expect(can(Role.Admin, Action.Update)).toBe(true);
    expect(can(Role.Admin, Action.Delete)).toBe(true);
  });

  it('offers a super administrator everything', () => {
    expect(can(Role.SuperAdmin, Action.Create)).toBe(true);
    expect(can(Role.SuperAdmin, Action.Delete)).toBe(true);
  });

  it('offers a role it does not know only the reading', () => {
    expect(can(9, Action.Read)).toBe(true);
    expect(can(9, Action.Create)).toBe(false);
    expect(can(9, Action.Update)).toBe(false);
    expect(can(9, Action.Delete)).toBe(false);
  });

  it('offers a person without a session nothing', () => {
    expect(can(null, Action.Read)).toBe(false);
    expect(can(undefined, Action.Create)).toBe(false);
  });
});
