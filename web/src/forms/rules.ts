/**
 * The rules the API enforces, written down for the person's benefit.
 *
 * They are the same rules the API's DTOs carry; the API is the one that
 * enforces them, and these only save a person a round trip.
 */

/** The account name: how long it may be. */
export const ACCOUNT_NAME_MAX = 24;

/** The real name: how long it may be. */
export const REAL_NAME_MAX = 20;

/** What a mobile number looks like. */
export const MOBILE_PATTERN = /^1[3-9]\d{9}$/;

/** The messages, in the words the API uses. */
export const messages = {
  accountNameEmpty: '用户名不能为空',
  accountNameTooLong: `用户名长度不能超过 ${ACCOUNT_NAME_MAX} 个字符`,
  realNameEmpty: '真实姓名不能为空',
  realNameTooLong: `真实姓名长度不能超过 ${REAL_NAME_MAX} 个字符`,
  passwordEmpty: '密码不能为空',
  repasswordEmpty: '重复密码不能为空',
  passwordsDiffer: '两次密码输入不一致',
  mobileWrong: '手机号格式不正确',
  commodityNameEmpty: '商品名称不能为空',
  columnIdNotANumber: '栏目 ID 必须是整数',
  marketPriceNegative: '市场价不能小于 0',
  saleMoneyNegative: '销售价不能小于 0',
} as const;
