import { create } from 'zustand';

import { ApiError } from '../api/client.js';
import { api } from '../api/endpoints.js';
import type { User } from '../api/types.js';

/** How many users fit on one page. */
export const PAGE_SIZE = 10;

export interface UsersState {
  users: User[];
  keyword: string;
  pageIndex: number;
  loading: boolean;
  error: string | null;
  /** Load the users. */
  load: () => Promise<void>;
  setKeyword: (keyword: string) => void;
  setPageIndex: (pageIndex: number) => void;
}

/**
 * The users of the current page, after the search.
 *
 * The API answers with every user and has no paging of its own, so the
 * console pages them in the browser.
 */
export function visibleUsers(state: UsersState): { users: User[]; total: number; pages: number } {
  const keyword = state.keyword.trim().toLowerCase();
  const matched = keyword
    ? state.users.filter((user) => user.accountName.toLowerCase().includes(keyword))
    : state.users;

  const pages = Math.max(Math.ceil(matched.length / PAGE_SIZE), 1);
  const pageIndex = Math.min(Math.max(state.pageIndex, 1), pages);
  const start = (pageIndex - 1) * PAGE_SIZE;

  return {
    users: matched.slice(start, start + PAGE_SIZE),
    total: matched.length,
    pages,
  };
}

export const useUsersStore = create<UsersState>((set) => ({
  users: [],
  keyword: '',
  pageIndex: 1,
  loading: false,
  error: null,

  load: async () => {
    set({ loading: true, error: null });
    try {
      const users = await api.users();
      set({ users, loading: false });
    } catch (failure) {
      set({
        loading: false,
        error: failure instanceof ApiError ? failure.message : '用户列表加载失败',
      });
    }
  },

  setKeyword: (keyword) => set({ keyword, pageIndex: 1 }),
  setPageIndex: (pageIndex) => set({ pageIndex }),
}));
