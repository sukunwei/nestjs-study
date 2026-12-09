import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { roleName } from '../stores/session.js';
import { useUsersStore, visibleUsers } from '../stores/users.js';

export function UsersPage() {
  const state = useUsersStore();
  const { load, setKeyword, setPageIndex } = state;
  const { users, total, pages } = visibleUsers(state);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <h1 className="text-xl font-semibold">用户</h1>

      <div className="mt-4 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">搜索账号</span>
          <input
            className="rounded border border-slate-300 px-3 py-1"
            name="keyword"
            value={state.keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <span className="text-sm text-slate-500">共 {total} 个用户</span>
      </div>

      {state.error ? (
        <div role="alert" className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm">
          <p className="text-red-700">{state.error}</p>
          <button
            type="button"
            className="mt-2 rounded border border-red-300 px-3 py-1"
            onClick={() => void load()}
          >
            重试
          </button>
        </div>
      ) : null}

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            <th className="py-2">ID</th>
            <th className="py-2">账号</th>
            <th className="py-2">真实姓名</th>
            <th className="py-2">手机号</th>
            <th className="py-2">角色</th>
            <th className="py-2">创建时间</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.userId} className="border-b border-slate-100">
              <td className="py-2">{user.userId}</td>
              <td className="py-2">{user.accountName}</td>
              <td className="py-2">{user.realName}</td>
              <td className="py-2">{user.mobile}</td>
              <td className="py-2">{roleName(user.role)}</td>
              <td className="py-2">{user.createTime}</td>
              <td className="py-2 text-right">
                <Link to={`/users/${user.userId}`} className="underline">
                  详情
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {users.length === 0 && !state.loading && !state.error ? (
        <p className="mt-4 text-sm text-slate-500">没有匹配的用户</p>
      ) : null}

      {pages > 1 ? (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button
            type="button"
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            disabled={state.pageIndex <= 1}
            onClick={() => setPageIndex(state.pageIndex - 1)}
          >
            上一页
          </button>
          <span className="text-slate-500">
            第 {state.pageIndex} / {pages} 页
          </span>
          <button
            type="button"
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            disabled={state.pageIndex >= pages}
            onClick={() => setPageIndex(state.pageIndex + 1)}
          >
            下一页
          </button>
        </div>
      ) : null}
    </div>
  );
}
