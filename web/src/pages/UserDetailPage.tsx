import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';

import { roleName } from '../stores/session.js';
import { useUsersStore } from '../stores/users.js';

export function UserDetailPage() {
  const { id } = useParams();
  const users = useUsersStore((state) => state.users);
  const loading = useUsersStore((state) => state.loading);
  const error = useUsersStore((state) => state.error);
  const load = useUsersStore((state) => state.load);

  useEffect(() => {
    // The list may not be loaded yet: the detail is one of its rows.
    if (users.length === 0) {
      void load();
    }
  }, [users.length, load]);

  const user = users.find((one) => String(one.userId) === id);

  if (error) {
    return (
      <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <h1 className="text-xl font-semibold">用户详情</h1>
        <p className="mt-4 text-sm text-slate-500">
          {loading ? '加载中…' : '没有找到该用户'}
        </p>
        <Link to="/users" className="mt-2 inline-block text-sm underline">
          回到用户列表
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">用户详情</h1>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex gap-2">
          <dt className="w-24 text-slate-500">账号</dt>
          <dd>{user.accountName}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 text-slate-500">真实姓名</dt>
          <dd>{user.realName}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 text-slate-500">手机号</dt>
          <dd>{user.mobile}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 text-slate-500">角色</dt>
          <dd>{roleName(user.role)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-24 text-slate-500">创建时间</dt>
          <dd>{user.createTime}</dd>
        </div>
      </dl>

      <Link to="/users" className="mt-4 inline-block text-sm underline">
        回到用户列表
      </Link>
    </div>
  );
}
