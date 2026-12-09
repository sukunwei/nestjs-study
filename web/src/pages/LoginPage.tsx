import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { ApiError } from '../api/client.js';
import { api } from '../api/endpoints.js';
import { messages } from '../forms/rules.js';
import { useSessionStore } from '../stores/session.js';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = useSessionStore((state) => state.signIn);
  const navigate = useNavigate();
  const location = useLocation();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('用户名和密码不能为空');
      return;
    }

    setBusy(true);
    try {
      const result = await api.login({ username: username.trim(), password });
      signIn(result.token);
      // Where they were going before the guard sent them here.
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : messages.passwordEmpty);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-xl font-semibold">登录</h1>

      <form className="mt-4 space-y-3" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-sm text-slate-500">用户名</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-sm text-slate-500">密码</span>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {busy ? '登录中…' : '登录'}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-500">
        还没有账号？
        <Link to="/register" className="ml-1 underline">
          注册
        </Link>
      </p>
    </div>
  );
}
