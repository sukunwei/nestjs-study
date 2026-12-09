import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App.js';
import { useCommoditiesStore } from '../stores/commodities.js';
import { clearSession, renderAt, signIn } from '../test/render.js';

const commodity = {
  id: 1,
  columnId: 1,
  name: '德玛西亚',
  description: '德玛西亚勇士',
  marketPrice: 999,
  saleMoney: 1350,
  createBy: 'system',
  createTime: '2026-12-08 10:00:00',
  updateBy: '0',
  updateTime: '2026-12-08 10:00:00',
};

/** Answer every request with this. */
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

function theList(): { code: number; data: { commodityList: typeof commodity[]; total: number }; msg: string } {
  return { code: 200, data: { commodityList: [commodity], total: 1 }, msg: 'Success' };
}

function requestsTo(path: string) {
  const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
  return fetchMock.mock.calls.filter((call) => String(call[0]).endsWith(path));
}

describe('the commodity list', () => {
  beforeEach(() => {
    clearSession();
    signIn(3);
    useCommoditiesStore.setState({
      list: [],
      total: 0,
      pageIndex: 1,
      pageSize: 10,
      keyword: '',
      loading: false,
      error: null,
    });
    vi.unstubAllGlobals();
  });

  it('shows the commodities and how many there are', async () => {
    answerWith(theList());
    renderAt('/commodities', <App />);

    expect(await screen.findByText('德玛西亚')).toBeInTheDocument();
    expect(screen.getByText('共 1 件商品')).toBeInTheDocument();
  });

  it('sends the keyword to the API', async () => {
    const user = userEvent.setup();
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    await user.type(screen.getByLabelText('关键字'), '德玛');

    await waitFor(() => expect(requestsTo('/commodity/list').length).toBeGreaterThan(1));
    const [, options] = requestsTo('/commodity/list').at(-1)!;
    expect(JSON.parse(options.body)).toMatchObject({ keywords: '德玛', pageIndex: 1 });
  });

  it('says the list could not be loaded and offers to try again', async () => {
    answerWith({ statusCode: 500, message: 'boom', msg: 'Service Error' }, 500);
    renderAt('/commodities', <App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument();
  });
});

describe('the commodity list and the role', () => {
  beforeEach(() => {
    clearSession();
    useCommoditiesStore.setState({
      list: [],
      total: 0,
      pageIndex: 1,
      pageSize: 10,
      keyword: '',
      loading: false,
      error: null,
    });
    vi.unstubAllGlobals();
  });

  it('offers a read-only user nothing that writes', async () => {
    signIn(3);
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    expect(screen.queryByRole('link', { name: '新建商品' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '编辑' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '删除' })).not.toBeInTheDocument();
  });

  it('offers a developer everything but the removal', async () => {
    signIn(2);
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    expect(screen.getByRole('link', { name: '新建商品' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '编辑' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '删除' })).not.toBeInTheDocument();
  });

  it('offers an administrator everything', async () => {
    signIn(1);
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    expect(screen.getByRole('link', { name: '新建商品' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '编辑' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '删除' })).toBeInTheDocument();
  });
});

describe('removing a commodity', () => {
  beforeEach(() => {
    clearSession();
    useCommoditiesStore.setState({
      list: [],
      total: 0,
      pageIndex: 1,
      pageSize: 10,
      keyword: '',
      loading: false,
      error: null,
    });
    vi.unstubAllGlobals();
    signIn(1);
  });

  it('asks the API only after the confirmation', async () => {
    const user = userEvent.setup();
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    await user.click(screen.getByRole('button', { name: '删除' }));
    expect(requestsTo('/commodity/delete')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: '确认' }));

    await waitFor(() => expect(requestsTo('/commodity/delete')).toHaveLength(1));
    const [, options] = requestsTo('/commodity/delete')[0];
    expect(JSON.parse(options.body)).toEqual({ id: 1 });
  });

  it('asks the API nothing when the person does not confirm', async () => {
    const user = userEvent.setup();
    answerWith(theList());
    renderAt('/commodities', <App />);
    await screen.findByText('德玛西亚');

    await user.click(screen.getByRole('button', { name: '删除' }));
    await user.click(screen.getByRole('button', { name: '取消' }));

    expect(requestsTo('/commodity/delete')).toHaveLength(0);
  });
});

describe('the new-commodity form', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
    signIn(2);
  });

  it('catches a missing field before the request is sent', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/commodities/new', <App />);

    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('商品名称不能为空');
    expect(requestsTo('/commodity/create')).toHaveLength(0);
  });

  it('asks the API to create the commodity', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, msg: 'Success' });
    renderAt('/commodities/new', <App />);

    await user.type(screen.getByLabelText('栏目 ID'), '1');
    await user.type(screen.getByLabelText('名称'), '亚索');
    await user.type(screen.getByLabelText('介绍'), '疾风剑豪');
    await user.type(screen.getByLabelText('市场价'), '800');
    await user.type(screen.getByLabelText('销售价'), '900');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => expect(requestsTo('/commodity/create')).toHaveLength(1));
    const [, options] = requestsTo('/commodity/create')[0];
    expect(JSON.parse(options.body)).toEqual({
      columnId: 1,
      name: '亚索',
      description: '疾风剑豪',
      marketPrice: 800,
      saleMoney: 900,
    });
  });
});

describe('the commodity editor', () => {
  beforeEach(() => {
    clearSession();
    vi.unstubAllGlobals();
    signIn(2);
  });

  it('loads the commodity by its id', async () => {
    answerWith({ code: 200, data: { commodity }, msg: 'Success' });
    renderAt('/commodities/1', <App />);

    expect(await screen.findByLabelText('名称')).toHaveValue('德玛西亚');
    expect(screen.getByLabelText('销售价')).toHaveValue('1350');
  });

  it('says there is no such commodity', async () => {
    answerWith({ statusCode: 404, message: "商品 '999' 不存在", msg: 'Client Error' }, 404);
    renderAt('/commodities/999', <App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('不存在');
  });

  it('sends only the field that changed', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, data: { commodity }, msg: 'Success' });
    renderAt('/commodities/1', <App />);
    await screen.findByLabelText('名称');

    await user.clear(screen.getByLabelText('销售价'));
    await user.type(screen.getByLabelText('销售价'), '1200');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => expect(requestsTo('/commodity/update')).toHaveLength(1));
    const [, options] = requestsTo('/commodity/update')[0];
    expect(JSON.parse(options.body)).toEqual({ id: 1, saleMoney: 1200 });
  });

  it('asks the API to change nothing when nothing was changed', async () => {
    const user = userEvent.setup();
    answerWith({ code: 200, data: { commodity }, msg: 'Success' });
    renderAt('/commodities/1', <App />);
    await screen.findByLabelText('名称');

    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(await screen.findByRole('status')).toHaveTextContent('已保存');
    expect(requestsTo('/commodity/update')).toHaveLength(0);
  });
});
