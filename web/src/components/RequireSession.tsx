import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useSessionStore } from '../stores/session.js';

/**
 * The screens that need a session.
 *
 * A person without one is sent to the sign-in screen, and the place they were
 * going is remembered, so signing in brings them back there.
 */
export function RequireSession() {
  const token = useSessionStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <Outlet />;
}
