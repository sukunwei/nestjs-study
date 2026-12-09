import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { useSessionStore } from '../stores/session.js';
import { tokenForRole } from './helpers.js';

/** Draw a part of the console at a URL. */
export function renderAt(path: string, element: ReactElement) {
  return render(<MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>);
}

/** Forget the session, so a test starts from nothing. */
export function clearSession(): void {
  window.localStorage.clear();
  useSessionStore.setState({ token: null, user: null });
}

/** Sign a person in with this role. */
export function signIn(role: number, username = 'test'): void {
  useSessionStore.getState().signIn(tokenForRole(role, username));
}
