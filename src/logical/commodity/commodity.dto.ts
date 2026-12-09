import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** The body of POST /commodity/list. */
export class QueryCommodityListDTO {
  @IsOptional()
  @IsInt({ message: '页码必须是整数' })
  @Min(1, { message: '页码不能小于 1' })
  readonly pageIndex?: number;

  @IsOptional()
  @IsInt({ message: '每页条数必须是整数' })
  @Min(1, { message: '每页条数不能小于 1' })
  @Max(100, { message: '每页条数不能超过 100' })
  readonly pageSize?: number;

  @IsOptional()
  @IsString({ message: '关键字必须是 String 类型' })
  @MaxLength(20, { message: '关键字长度不能超过 20 个字符' })
  readonly keywords?: string;
}

/** The body of POST /commodity/create. */
export class CreateCommodityDTO {
  @IsInt({ message: '栏目 ID 必须是整数' })
  @Min(0, { message: '栏目 ID 不能小于 0' })
  readonly columnId: number;

  @IsString({ message: '商品名称必须是 String 类型' })
  @IsNotEmpty({ message: '商品名称不能为空' })
  @MaxLength(10, { message: '商品名称长度不能超过 10 个字符' })
  readonly name: string;

  @IsOptional()
  @IsString({ message: '商品介绍必须是 String 类型' })
  @MaxLength(20, { message: '商品介绍长度不能超过 20 个字符' })
  readonly description?: string;

  @IsOptional()
  @IsNumber({}, { message: '市场价必须是数字' })
  @Min(0, { message: '市场价不能小于 0' })
  readonly marketPrice?: number;

  @IsOptional()
  @IsNumber({}, { message: '销售价必须是数字' })
  @Min(0, { message: '销售价不能小于 0' })
  readonly saleMoney?: number;
}

/** The body of POST /commodity/update: every field but the id is optional. */
export class UpdateCommodityDTO {
  @IsInt({ message: '商品 ID 必须是整数' })
  @Min(1, { message: '商品 ID 不能小于 1' })
  readonly id: number;

  @IsOptional()
  @IsInt({ message: '栏目 ID 必须是整数' })
  @Min(0, { message: '栏目 ID 不能小于 0' })
  readonly columnId?: number;

  @IsOptional()
  @IsString({ message: '商品名称必须是 String 类型' })
  @IsNotEmpty({ message: '商品名称不能为空' })
  @MaxLength(10, { message: '商品名称长度不能超过 10 个字符' })
  readonly name?: string;

  @IsOptional()
  @IsString({ message: '商品介绍必须是 String 类型' })
  @MaxLength(20, { message: '商品介绍长度不能超过 20 个字符' })
  readonly description?: string;

  @IsOptional()
  @IsNumber({}, { message: '市场价必须是数字' })
  @Min(0, { message: '市场价不能小于 0' })
  readonly marketPrice?: number;

  @IsOptional()
  @IsNumber({}, { message: '销售价必须是数字' })
  @Min(0, { message: '销售价不能小于 0' })
  readonly saleMoney?: number;
}

/** The body of POST /commodity/delete. */
export class DeleteCommodityDTO {
  @IsInt({ message: '商品 ID 必须是整数' })
  @Min(1, { message: '商品 ID 不能小于 1' })
  readonly id: number;
}
