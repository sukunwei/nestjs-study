import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Action, can } from '../auth/permissions.js';
import { useCommoditiesStore } from '../stores/commodities.js';
import { useSessionStore } from '../stores/session.js';

export function CommoditiesPage() {
  const state = useCommoditiesStore();
  const { load, setKeyword, setPageIndex, remove } = state;
  const role = useSessionStore((session) => session.user?.role);
  const [askingToDelete, setAskingToDelete] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    void load();
  }, [load]);

  const pages = Math.max(Math.ceil(state.total / state.pageSize), 1);

  async function onRemove(id: number) {
    setRemoving(true);
    try {
      await remove(id);
      setAskingToDelete(null);
    } catch {
      // The store keeps the message; the row stays.
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">商品</h1>
        {can(role, Action.Create) ? (
          <Link
            to="/commodities/new"
            className="rounded bg-slate-900 px-3 py-1 text-sm text-white"
          >
            新建商品
          </Link>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">关键字</span>
          <input
            className="rounded border border-slate-300 px-3 py-1"
            name="keyword"
            value={state.keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <span className="text-sm text-slate-500">共 {state.total} 件商品</span>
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
            <th className="py-2">名称</th>
            <th className="py-2">介绍</th>
            <th className="py-2">市场价</th>
            <th className="py-2">销售价</th>
            <th className="py-2">创建人</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {state.list.map((commodity) => (
            <tr key={commodity.id} className="border-b border-slate-100">
              <td className="py-2">{commodity.id}</td>
              <td className="py-2">{commodity.name}</td>
              <td className="py-2">{commodity.description}</td>
              <td className="py-2">{commodity.marketPrice}</td>
              <td className="py-2">{commodity.saleMoney}</td>
              <td className="py-2">{commodity.createBy}</td>
              <td className="py-2 text-right">
                <div className="flex items-center justify-end gap-3">
                  {can(role, Action.Update) ? (
                    <Link to={`/commodities/${commodity.id}`} className="underline">
                      编辑
                    </Link>
                  ) : null}

                  {can(role, Action.Delete) ? (
                    askingToDelete === commodity.id ? (
                      <>
                        <span className="text-slate-500">确定删除？</span>
                        <button
                          type="button"
                          className="rounded border border-red-300 px-2 py-1 text-red-600 disabled:opacity-40"
                          disabled={removing}
                          onClick={() => void onRemove(commodity.id)}
                        >
                          确认
                        </button>
                        <button
                          type="button"
                          className="rounded border border-slate-300 px-2 py-1"
                          onClick={() => setAskingToDelete(null)}
                        >
                          取消
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="text-red-600 underline"
                        onClick={() => setAskingToDelete(commodity.id)}
                      >
                        删除
                      </button>
                    )
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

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
