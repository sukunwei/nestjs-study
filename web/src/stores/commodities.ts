import { create } from 'zustand';

import { ApiError } from '../api/client.js';
import { api } from '../api/endpoints.js';
import type { Commodity, CreateCommodityRequest, UpdateCommodityRequest } from '../api/types.js';

export interface CommoditiesState {
  list: Commodity[];
  total: number;
  pageIndex: number;
  pageSize: number;
  keyword: string;
  loading: boolean;
  error: string | null;
  /** Load the page of the list. */
  load: () => Promise<void>;
  setKeyword: (keyword: string) => void;
  setPageIndex: (pageIndex: number) => void;
  /** Create a commodity and reload the list. */
  create: (body: CreateCommodityRequest) => Promise<void>;
  /** Change a commodity and reload the list. */
  update: (body: UpdateCommodityRequest) => Promise<void>;
  /** Remove a commodity and reload the list. */
  remove: (id: number) => Promise<void>;
}

export const useCommoditiesStore = create<CommoditiesState>((set, get) => ({
  list: [],
  total: 0,
  pageIndex: 1,
  pageSize: 10,
  keyword: '',
  loading: false,
  error: null,

  load: async () => {
    const { pageIndex, pageSize, keyword } = get();
    set({ loading: true, error: null });
    try {
      const result = await api.commodityList({ pageIndex, pageSize, keywords: keyword });
      set({
        list: result?.commodityList ?? [],
        total: Number(result?.total ?? 0),
        loading: false,
      });
    } catch (failure) {
      set({
        loading: false,
        error: failure instanceof ApiError ? failure.message : '商品列表加载失败',
      });
    }
  },

  setKeyword: (keyword) => {
    set({ keyword, pageIndex: 1 });
    void get().load();
  },

  setPageIndex: (pageIndex) => {
    set({ pageIndex });
    void get().load();
  },

  create: async (body) => {
    await api.createCommodity(body);
    await get().load();
  },

  update: async (body) => {
    await api.updateCommodity(body);
    await get().load();
  },

  remove: async (id) => {
    await api.deleteCommodity({ id });
    await get().load();
  },
}));
