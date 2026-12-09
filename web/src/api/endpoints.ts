import { request } from './client.js';
import type {
  Commodity,
  CommodityList,
  CommodityListRequest,
  CreateCommodityRequest,
  DeleteCommodityRequest,
  LoginRequest,
  RegisterRequest,
  UpdateCommodityRequest,
  User,
} from './types.js';

/** Every call the console makes. */
export const api = {
  login: (body: LoginRequest) =>
    request<{ token: string }>('/user/login', { method: 'POST', body }),

  register: (body: RegisterRequest) => request<void>('/user/register', { method: 'POST', body }),

  users: () => request<User[]>('/user'),

  findUser: (accountName: string) =>
    request<{ user: User }>('/user/find-one', { method: 'POST', body: { accountName } }),

  commodityList: (body: CommodityListRequest) =>
    request<CommodityList>('/commodity/list', { method: 'POST', body }),

  findCommodity: (id: number) =>
    request<{ commodity: Commodity }>('/commodity/find-one', { method: 'POST', body: { id } }),

  createCommodity: (body: CreateCommodityRequest) =>
    request<void>('/commodity/create', { method: 'POST', body }),

  updateCommodity: (body: UpdateCommodityRequest) =>
    request<void>('/commodity/update', { method: 'POST', body }),

  deleteCommodity: (body: DeleteCommodityRequest) =>
    request<void>('/commodity/delete', { method: 'POST', body }),
};
