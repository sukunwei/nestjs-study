import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { ApiError } from '../api/client.js';
import { api } from '../api/endpoints.js';
import {
  ACCOUNT_NAME_MAX,
  messages,
  MOBILE_PATTERN,
  REAL_NAME_MAX,
} from '../forms/rules.js';

export function RegisterPage() {
  const [accountName, setAccountName] = useState('');
  const [realName, setRealName] = useState('');
  const [password, setPassword] = useState('');
  const [repassword, setRepassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(false);

    // The rules the API enforces, checked here so a person does not have to
    // wait for a round trip to hear about them.
    if (!accountName.trim()) {
      setError(messages.accountNameEmpty);
      return;
    }
    if (accountName.trim().length > ACCOUNT_NAME_MAX) {
      setError(messages.accountNameTooLong);
      return;
    }
    if (!realName.trim()) {
      setError(messages.realNameEmpty);
      return;
    }
    if (realName.trim().length > REAL_NAME_MAX) {
      setError(messages.realNameTooLong);
      return;
    }
    if (!password) {
      setError(messages.passwordEmpty);
      return;
    }
    if (!repassword) {
      setError(messages.repasswordEmpty);
      return;
    }
    if (password !== repassword) {
      setError(messages.passwordsDiffer);
      return;
    }
    if (mobile.trim() && !MOBILE_PATTERN.test(mobile.trim())) {
      setError(messages.mobileWrong);
      return;
    }

    setBusy(true);
    try {
      await api.register({
        accountName: accountName.trim(),
        realName: realName.trim(),
        password,
        repassword,
        ...(mobile.trim() ? { mobile: mobile.trim() } : {}),
      });
      setDone(true);
    } catch (failure) {
      // The form keeps what the person filled in.
      setError(failure instanceof ApiError ? failure.message : '注册失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-xl font-semibold">注册</h1>

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-sm text-slate-500">用户名</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="accountName"
            autoComplete="username"
            value={accountName}
            onChange={(event) => setAccountName(event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">真实姓名</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="realName"
            value={realName}
            onChange={(event) => setRealName(event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">密码</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">重复密码</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="repassword"
            type="password"
            autoComplete="new-password"
            value={repassword}
            onChange={(event) => setRepassword(event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">手机号（选填）</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="mobile"
            value={mobile}
            onChange={(event) => setMobile(event.target.value)}
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
        {done ? (
          <p role="status" className="text-sm text-emerald-700">
            注册成功，可以用这个账号登录了。
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {busy ? '注册中…' : '注册'}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-500">
        已经有账号了？
        <Link to="/login" className="ml-1 underline">
          登录
        </Link>
      </p>
    </div>
  );
}
