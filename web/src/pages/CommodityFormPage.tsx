import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ApiError } from '../api/client.js';
import { api } from '../api/endpoints.js';
import type { Commodity, CreateCommodityRequest, UpdateCommodityRequest } from '../api/types.js';
import { messages } from '../forms/rules.js';

interface FormValues {
  columnId: string;
  name: string;
  description: string;
  marketPrice: string;
  saleMoney: string;
}

const emptyForm: FormValues = {
  columnId: '',
  name: '',
  description: '',
  marketPrice: '',
  saleMoney: '',
};

/** The values the API wants, from what the form holds. */
function toRequest(values: FormValues): CreateCommodityRequest {
  return {
    columnId: Number(values.columnId),
    name: values.name.trim(),
    ...(values.description.trim() ? { description: values.description.trim() } : {}),
    ...(values.marketPrice.trim() ? { marketPrice: Number(values.marketPrice) } : {}),
    ...(values.saleMoney.trim() ? { saleMoney: Number(values.saleMoney) } : {}),
  };
}

/** The fields that differ from what the commodity had. */
function changedFields(original: Commodity, values: FormValues): UpdateCommodityRequest {
  const changes: UpdateCommodityRequest = { id: original.id };

  if (Number(values.columnId) !== original.columnId) {
    changes.columnId = Number(values.columnId);
  }
  if (values.name.trim() !== original.name) {
    changes.name = values.name.trim();
  }
  if (values.description.trim() !== original.description) {
    changes.description = values.description.trim();
  }
  if (values.marketPrice.trim() && Number(values.marketPrice) !== Number(original.marketPrice)) {
    changes.marketPrice = Number(values.marketPrice);
  }
  if (values.saleMoney.trim() && Number(values.saleMoney) !== Number(original.saleMoney)) {
    changes.saleMoney = Number(values.saleMoney);
  }

  return changes;
}

export function CommodityFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();

  const [values, setValues] = useState<FormValues>(emptyForm);
  const [original, setOriginal] = useState<Commodity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;

    setLoading(true);
    void api
      .findCommodity(Number(id))
      .then((result) => {
        if (!alive) return;
        const commodity = result.commodity;
        setOriginal(commodity);
        setValues({
          columnId: String(commodity.columnId),
          name: commodity.name,
          description: commodity.description,
          marketPrice: String(commodity.marketPrice),
          saleMoney: String(commodity.saleMoney),
        });
      })
      .catch((failure: unknown) => {
        if (!alive) return;
        setError(failure instanceof ApiError ? failure.message : '商品加载失败');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [id]);

  function set(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(false);

    if (!values.name.trim()) {
      setError(messages.commodityNameEmpty);
      return;
    }
    if (!values.columnId.trim() || Number.isNaN(Number(values.columnId))) {
      setError(messages.columnIdNotANumber);
      return;
    }
    if (values.marketPrice.trim() && Number(values.marketPrice) < 0) {
      setError(messages.marketPriceNegative);
      return;
    }
    if (values.saleMoney.trim() && Number(values.saleMoney) < 0) {
      setError(messages.saleMoneyNegative);
      return;
    }

    setBusy(true);
    try {
      if (isNew) {
        await api.createCommodity(toRequest(values));
        setDone(true);
        navigate('/commodities');
        return;
      }

      if (!original) {
        setError('商品加载失败');
        return;
      }
      const changes = changedFields(original, values);
      if (Object.keys(changes).length === 1) {
        // Nothing changed: the API is not asked to change anything.
        setDone(true);
        return;
      }
      await api.updateCommodity(changes);
      setDone(true);
    } catch (failure) {
      // The form keeps what the person filled in.
      setError(failure instanceof ApiError ? failure.message : '保存失败');
    } finally {
      setBusy(false);
    }
  }

  if (!isNew && !original && error) {
    return (
      <div>
        <h1 className="text-xl font-semibold">商品表单</h1>
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-xl font-semibold">{isNew ? '新建商品' : '编辑商品'}</h1>

      {loading ? <p className="mt-4 text-sm text-slate-500">加载中…</p> : null}

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-sm text-slate-500">栏目 ID</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="columnId"
            value={values.columnId}
            onChange={(event) => set('columnId', event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">名称</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="name"
            value={values.name}
            onChange={(event) => set('name', event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">介绍</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="description"
            value={values.description}
            onChange={(event) => set('description', event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">市场价</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="marketPrice"
            value={values.marketPrice}
            onChange={(event) => set('marketPrice', event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">销售价</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="saleMoney"
            value={values.saleMoney}
            onChange={(event) => set('saleMoney', event.target.value)}
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
        {done ? (
          <p role="status" className="text-sm text-emerald-700">
            已保存
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {busy ? '保存中…' : '保存'}
        </button>
      </form>
    </div>
  );
}
