import { screen, within } from '@testing-library/react';

import { App } from './App.js';
import { clearSession, renderAt, signIn } from './test/render.js';

describe('the console', () => {
  beforeEach(() => {
    clearSession();
  });

  it('draws its header with a link to the sign-in screen when nobody is signed in', () => {
    renderAt('/', <App />);

    expect(screen.getByRole('link', { name: '登录' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '用户' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '商品' })).toBeInTheDocument();
  });

  it('draws the signed-in state in the header', () => {
    signIn(2);
    renderAt('/', <App />);

    expect(screen.getByText('测试账号（开发&测试&运营）')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '退出登录' })).toBeInTheDocument();
  });

  it('draws every screen on its own route', () => {
    signIn(3);

    const screens: [string, string][] = [
      ['/login', '登录'],
      ['/register', '注册'],
      ['/users', '用户'],
      ['/users/1', '用户详情'],
      ['/commodities', '商品'],
      ['/commodities/new', '新建商品'],
      ['/commodities/1', '编辑商品'],
    ];

    for (const [path, heading] of screens) {
      const { container, unmount } = renderAt(path, <App />);

      expect(within(container).getByRole('heading', { name: heading })).toBeInTheDocument();
      unmount();
    }
  });

  it('draws the not-found screen for an unknown URL', () => {
    renderAt('/nowhere', <App />);

    expect(screen.getByRole('heading', { name: '页面不存在' })).toBeInTheDocument();
  });
});
