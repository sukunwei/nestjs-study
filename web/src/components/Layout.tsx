import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { roleName, useSessionStore } from '../stores/session.js';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-medium text-slate-900' : 'text-slate-500 hover:text-slate-900';

export function Layout() {
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-base font-semibold">
            Nest zero to one
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <NavLink to="/users" className={linkClass}>
              用户
            </NavLink>
            <NavLink to="/commodities" className={linkClass}>
              商品
            </NavLink>

            {user ? (
              <>
                <span className="text-slate-500">
                  {user.realName || user.username}（{roleName(user.role)}）
                </span>
                <button
                  type="button"
                  className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100"
                  onClick={() => {
                    signOut();
                    navigate('/login');
                  }}
                >
                  退出登录
                </button>
              </>
            ) : (
              <Link to="/login" className="text-slate-500 hover:text-slate-900">
                登录
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
