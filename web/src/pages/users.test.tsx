import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App.js';
import { clearSession, renderAt, signIn } from '../test/render.js';
import { useUsersStore } from '../stores/users.js';

const users = [
  {
    userId: 2,
    accountName: 'koa2',
    realName: '张三',
    mobile: '13800000002',
    role: 2,
    userStatus: 1,
    createTime: '2026-12-08 10:00:00',
    updateTime: '2026-12-08 10:00:00',
  },
  {
    userId: 1,
    accountName: 'admin',
    realName: '管理员',
    mobile: '13800000001',
    role: 0,
    userStatus: 1,
    createTime: '2026-12-08 09:00:00',
    updateTime: '2026-12-08 09:00:00',
  },
];

/** Answer with the users, or with a failure. */
function answerWithUsers(body: unknown = { code: 200, data: users, msg: 'Success' }): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(body)),
    }),
  );
}

describe('the user list', () => {
  beforeEach(() => {
    clearSession();
    useUsersStore.setState({ users: [], keyword: '', pageIndex: 1, loading: false, error: null });
    vi.unstubAllGlobals();
    signIn(3);
  });

  it('shows the users and how many there are', async () => {
    answerWithUsers();
    renderAt('/users', <App />);

    expect(await screen.findByText('koa2')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
    expect(screen.getByText('共 2 个用户')).toBeInTheDocument();
  });

  it('narrows the list down by account name', async () => {
    const user = userEvent.setup();
    answerWithUsers();
    renderAt('/users', <App />);
    await screen.findByText('koa2');

    await user.type(screen.getByLabelText('搜索账号'), 'koa');

    expect(screen.getByText('koa2')).toBeInTheDocument();
    expect(screen.queryByText('admin')).not.toBeInTheDocument();
    expect(screen.getByText('共 1 个用户')).toBeInTheDocument();
  });

  it('brings everyone back when the search is emptied', async () => {
    const user = userEvent.setup();
    answerWithUsers();
    renderAt('/users', <App />);
    await screen.findByText('koa2');

    await user.type(screen.getByLabelText('搜索账号'), 'koa');
    expect(screen.queryByText('admin')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('搜索账号'));

    expect(await screen.findByText('admin')).toBeInTheDocument();
  });

  it('says that no user matches', async () => {
    const user = userEvent.setup();
    answerWithUsers();
    renderAt('/users', <App />);
    await screen.findByText('koa2');

    await user.type(screen.getByLabelText('搜索账号'), 'nobody');

    expect(await screen.findByText('没有匹配的用户')).toBeInTheDocument();
  });

  it('says the list could not be loaded and offers to try again', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: () => Promise.resolve(JSON.stringify({ statusCode: 500, message: 'boom', msg: 'Service Error' })),
      }),
    );
    renderAt('/users', <App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument();
  });

  it('pages through the users', async () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      ...users[1],
      userId: index + 1,
      accountName: `user-${index + 1}`,
    }));
    answerWithUsers({ code: 200, data: many, msg: 'Success' });
    const user = userEvent.setup();
    renderAt('/users', <App />);
    await screen.findByText('user-1');

    expect(screen.getByText('第 1 / 2 页')).toBeInTheDocument();
    expect(screen.getByText('user-10')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '下一页' }));

    expect(await screen.findByText('第 2 / 2 页')).toBeInTheDocument();
    expect(screen.getByText('user-11')).toBeInTheDocument();
    expect(screen.queryByText('user-1')).not.toBeInTheDocument();
  });
});

describe('the user detail', () => {
  beforeEach(() => {
    clearSession();
    useUsersStore.setState({ users: [], keyword: '', pageIndex: 1, loading: false, error: null });
    vi.unstubAllGlobals();
    signIn(3);
  });

  it('shows what is known about the user', async () => {
    answerWithUsers();
    renderAt('/users/2', <App />);

    expect(await screen.findByText('张三')).toBeInTheDocument();
    expect(screen.getByText('13800000002')).toBeInTheDocument();
    expect(screen.getByText('开发&测试&运营')).toBeInTheDocument();
    expect(screen.getByText('2026-12-08 10:00:00')).toBeInTheDocument();
  });

  it('draws no password and no salt', async () => {
    answerWithUsers();
    renderAt('/users/2', <App />);

    await screen.findByText('张三');

    expect(screen.queryByText(/passwd/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/salt/i)).not.toBeInTheDocument();
  });

  it('says there is no such user', async () => {
    answerWithUsers();
    renderAt('/users/999', <App />);

    expect(await screen.findByText('没有找到该用户')).toBeInTheDocument();
  });
});
