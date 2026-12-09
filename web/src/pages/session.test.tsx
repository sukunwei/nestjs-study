import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App.js';
import { clearSession, renderAt, signIn } from '../test/render.js';
import { answerWithRoutes } from '../test/helpers.js';

/** Answer the next request with this. */
function answerWith(body: unknown, status = 200): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      text: () => Promise.resolve(JSON.stringify(body)),
    }),
  );
}

function lastRequest() {
  const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
  return fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
}

describe('the sign-in screen', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  it('catches an empty field before the request is sent', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, data: { token: 'a.jwt.token' }, msg: '登录成功' });
    renderAt('/login', <App />);

    await user.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('用户名和密码不能为空');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('shows the API its message when the password is wrong', async () => {
    const user = userEvent.setup();
    answerWith({ code: 600, msg: '账号或密码不正确' });
    renderAt('/login', <App />);

    await user.type(screen.getByLabelText('用户名'), 'test');
    await user.type(screen.getByLabelText('密码'), 'wrong');
    await user.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('账号或密码不正确');
  });

  it('shows the API its message when there is no such account', async () => {
    const user = userEvent.setup();
    answerWith({ code: 600, msg: '查无此人' });
    renderAt('/login', <App />);

    await user.type(screen.getByLabelText('用户名'), 'nobody');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('查无此人');
  });

  it('keeps the session when the sign-in works', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, data: { token: 'a.jwt.token' }, msg: '登录成功' });
    renderAt('/login', <App />);

    await user.type(screen.getByLabelText('用户名'), 'test');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await waitFor(() => expect(window.localStorage.getItem('nest-zero-to-one.token')).toBe('a.jwt.token'));
  });
});

describe('the sign-up screen', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  async function fillTheForm(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText('用户名'), 'koa2');
    await user.type(screen.getByLabelText('真实姓名'), '张三');
    await user.type(screen.getByLabelText('密码'), 'a123456');
    await user.type(screen.getByLabelText('重复密码'), 'a123456');
  }

  it('catches two different passwords before the request is sent', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/register', <App />);

    await user.type(screen.getByLabelText('用户名'), 'koa2');
    await user.type(screen.getByLabelText('真实姓名'), '张三');
    await user.type(screen.getByLabelText('密码'), 'a123456');
    await user.type(screen.getByLabelText('重复密码'), 'b123456');
    await user.click(screen.getByRole('button', { name: '注册' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('两次密码输入不一致');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('catches a missing field before the request is sent', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/register', <App />);

    await user.click(screen.getByRole('button', { name: '注册' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('用户名不能为空');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('catches a mobile number that is not one before the request is sent', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/register', <App />);

    await fillTheForm(user);
    await user.type(screen.getByLabelText('手机号（选填）'), '123');
    await user.click(screen.getByRole('button', { name: '注册' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('手机号格式不正确');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('shows the API its message when the account name is taken, and keeps the form', async () => {
    const user = userEvent.setup();
    answerWith({ code: 400, msg: '用户已存在' });
    renderAt('/register', <App />);

    await fillTheForm(user);
    await user.click(screen.getByRole('button', { name: '注册' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('用户已存在');
    expect(screen.getByLabelText('用户名')).toHaveValue('koa2');
    expect(screen.getByLabelText('真实姓名')).toHaveValue('张三');
  });

  it('creates the account when the form is good', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/register', <App />);

    await fillTheForm(user);
    await user.click(screen.getByRole('button', { name: '注册' }));

    expect(await screen.findByRole('status')).toHaveTextContent('注册成功');
    const [path, options] = lastRequest();
    expect(path).toContain('/user/register');
    expect(JSON.parse(options.body)).toMatchObject({
      accountName: 'koa2',
      realName: '张三',
      password: 'a123456',
      repassword: 'a123456',
    });
  });
});

describe('the guard for the screens that need a session', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  it('sends a person without a session to the sign-in screen', () => {
    renderAt('/commodities', <App />);

    expect(screen.getByRole('heading', { name: '登录' })).toBeInTheDocument();
  });

  it('brings the person back to where they were going once they sign in', async () => {
    const user = userEvent.setup();
    answerWithRoutes({
      '/user/login': { code: 200, data: { token: 'a.jwt.token' }, msg: '登录成功' },
      '/commodity/list': { code: 200, data: { commodityList: [], total: 0 }, msg: 'Success' },
    });
    renderAt('/commodities', <App />);

    expect(screen.getByRole('heading', { name: '登录' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('用户名'), 'test');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: '商品' })).toBeInTheDocument());
  });

  it('lets a person with a session through', () => {
    signIn(3);
    renderAt('/commodities', <App />);

    expect(screen.getByRole('heading', { name: '商品' })).toBeInTheDocument();
  });
});
