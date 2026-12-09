/**
 * The shapes the API answers with, written from the backend's OpenAPI
 * document (`/api-doc-json`).
 */

/** The body of a business answer. */
export interface ApiResult<T> {
  code: number;
  data?: T;
  msg: string;
}

/** The body of an exception answer. */
export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  msg: string;
}

/** A user, as the API shows it. It never carries a password. */
export interface User {
  userId: number;
  accountName: string;
  realName: string;
  mobile: string;
  role: number;
  userStatus: number;
  createTime: string;
  updateTime: string;
}

/** One commodity. */
export interface Commodity {
  id: number;
  columnId: number;
  name: string;
  description: string;
  marketPrice: number;
  saleMoney: number;
  createBy: string;
  createTime: string;
  updateBy: string;
  updateTime: string;
}

/** The answer of the commodity list. */
export interface CommodityList {
  commodityList: Commodity[];
  total: number;
}

/** The body of the sign-in request. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** The answer of the sign-in request. */
export interface LoginResponse {
  code: number;
  data: { token: string };
  msg: string;
}

/** The body of the account creation request. */
export interface RegisterRequest {
  accountName: string;
  realName: string;
  password: string;
  repassword: string;
  mobile?: string;
}

/** The body of the commodity list request. */
export interface CommodityListRequest {
  pageIndex?: number;
  pageSize?: number;
  keywords?: string;
}

/** The body of the commodity creation request. */
export interface CreateCommodityRequest {
  columnId: number;
  name: string;
  description?: string;
  marketPrice?: number;
  saleMoney?: number;
}

/** The body of the commodity change request: only the fields that changed. */
export interface UpdateCommodityRequest {
  id: number;
  columnId?: number;
  name?: string;
  description?: string;
  marketPrice?: number;
  saleMoney?: number;
}

/** The body of the commodity removal request. */
export interface DeleteCommodityRequest {
  id: number;
}
