import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** The body of POST /commodity/list. */
export class QueryCommodityListDTO {
  @ApiPropertyOptional({ description: '页码，从 1 开始', example: 1, minimum: 1 })
  @IsOptional()
  @IsInt({ message: '页码必须是整数' })
  @Min(1, { message: '页码不能小于 1' })
  readonly pageIndex?: number;

  @ApiPropertyOptional({ description: '每页条数', example: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt({ message: '每页条数必须是整数' })
  @Min(1, { message: '每页条数不能小于 1' })
  @Max(100, { message: '每页条数不能超过 100' })
  readonly pageSize?: number;

  @ApiPropertyOptional({ description: '商品名称关键字', example: '德玛', maxLength: 20 })
  @IsOptional()
  @IsString({ message: '关键字必须是 String 类型' })
  @MaxLength(20, { message: '关键字长度不能超过 20 个字符' })
  readonly keywords?: string;
}

/** The body of POST /commodity/create. */
export class CreateCommodityDTO {
  @ApiProperty({ description: '栏目 ID', example: 1, minimum: 0 })
  @IsInt({ message: '栏目 ID 必须是整数' })
  @Min(0, { message: '栏目 ID 不能小于 0' })
  readonly columnId: number;

  @ApiProperty({ description: '商品名称', example: '德玛西亚', maxLength: 10 })
  @IsString({ message: '商品名称必须是 String 类型' })
  @IsNotEmpty({ message: '商品名称不能为空' })
  @MaxLength(10, { message: '商品名称长度不能超过 10 个字符' })
  readonly name: string;

  @ApiPropertyOptional({ description: '商品介绍', example: '德玛西亚勇士', maxLength: 20 })
  @IsOptional()
  @IsString({ message: '商品介绍必须是 String 类型' })
  @MaxLength(20, { message: '商品介绍长度不能超过 20 个字符' })
  readonly description?: string;

  @ApiPropertyOptional({ description: '市场价', example: 999, minimum: 0 })
  @IsOptional()
  @IsNumber({}, { message: '市场价必须是数字' })
  @Min(0, { message: '市场价不能小于 0' })
  readonly marketPrice?: number;

  @ApiPropertyOptional({ description: '销售价', example: 1350, minimum: 0 })
  @IsOptional()
  @IsNumber({}, { message: '销售价必须是数字' })
  @Min(0, { message: '销售价不能小于 0' })
  readonly saleMoney?: number;
}

/** The body of POST /commodity/update: every field but the id is optional. */
export class UpdateCommodityDTO {
  @ApiProperty({ description: '商品 ID', example: 1, minimum: 1 })
  @IsInt({ message: '商品 ID 必须是整数' })
  @Min(1, { message: '商品 ID 不能小于 1' })
  readonly id: number;

  @ApiPropertyOptional({ description: '栏目 ID', example: 1, minimum: 0 })
  @IsOptional()
  @IsInt({ message: '栏目 ID 必须是整数' })
  @Min(0, { message: '栏目 ID 不能小于 0' })
  readonly columnId?: number;

  @ApiPropertyOptional({ description: '商品名称', example: '德玛西亚', maxLength: 10 })
  @IsOptional()
  @IsString({ message: '商品名称必须是 String 类型' })
  @IsNotEmpty({ message: '商品名称不能为空' })
  @MaxLength(10, { message: '商品名称长度不能超过 10 个字符' })
  readonly name?: string;

  @ApiPropertyOptional({ description: '商品介绍', example: '德玛西亚勇士', maxLength: 20 })
  @IsOptional()
  @IsString({ message: '商品介绍必须是 String 类型' })
  @MaxLength(20, { message: '商品介绍长度不能超过 20 个字符' })
  readonly description?: string;

  @ApiPropertyOptional({ description: '市场价', example: 999, minimum: 0 })
  @IsOptional()
  @IsNumber({}, { message: '市场价必须是数字' })
  @Min(0, { message: '市场价不能小于 0' })
  readonly marketPrice?: number;

  @ApiPropertyOptional({ description: '销售价', example: 1350, minimum: 0 })
  @IsOptional()
  @IsNumber({}, { message: '销售价必须是数字' })
  @Min(0, { message: '销售价不能小于 0' })
  readonly saleMoney?: number;
}

/** The body of POST /commodity/delete. */
export class DeleteCommodityDTO {
  @ApiProperty({ description: '商品 ID', example: 1, minimum: 1 })
  @IsInt({ message: '商品 ID 必须是整数' })
  @Min(1, { message: '商品 ID 不能小于 1' })
  readonly id: number;
}

/** The body of POST /commodity/find-one. */
export class FindOneCommodityDTO {
  @ApiProperty({ description: '商品 ID', example: 1, minimum: 1 })
  @IsInt({ message: '商品 ID 必须是整数' })
  @Min(1, { message: '商品 ID 不能小于 1' })
  readonly id: number;
}
