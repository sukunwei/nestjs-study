import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

/**
 * The body of POST /user/register.
 *
 * There is no `role` here on purpose: the role is set by the server. The
 * validation pipe drops the fields the DTO does not declare, so a client
 * cannot send one.
 */
export class RegisterInfoDTO {
  @ApiProperty({ description: '用户名', example: 'koa2', maxLength: 24 })
  @IsString({ message: '用户名必须是 String 类型' })
  @IsNotEmpty({ message: '用户名不能为空' })
  @MaxLength(24, { message: '用户名长度不能超过 24 个字符' })
  readonly accountName: string;

  @ApiProperty({ description: '真实姓名', example: '张三', maxLength: 20 })
  @IsString({ message: '真实姓名必须是 String 类型' })
  @IsNotEmpty({ message: '真实姓名不能为空' })
  @MaxLength(20, { message: '真实姓名长度不能超过 20 个字符' })
  readonly realName: string;

  @ApiProperty({ description: '密码', example: 'a123456' })
  @IsString({ message: '密码必须是 String 类型' })
  @IsNotEmpty({ message: '密码不能为空' })
  readonly password: string;

  @ApiProperty({ description: '重复密码', example: 'a123456' })
  @IsString({ message: '重复密码必须是 String 类型' })
  @IsNotEmpty({ message: '重复密码不能为空' })
  readonly repassword: string;

  // The column is varchar(15), so the mobile number is a string. An empty
  // one means "no mobile number": the service stores '0' then.
  @ApiPropertyOptional({ description: '手机号码', example: '13800000000' })
  @ValidateIf((dto: RegisterInfoDTO) => dto.mobile !== undefined && dto.mobile !== '')
  @IsString({ message: '手机号必须是 String 类型' })
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  readonly mobile?: string;
}

/** The body of POST /user/find-one. */
export class FindOneUserDTO {
  @ApiProperty({ description: '用户名', example: 'koa2', maxLength: 24 })
  @IsString({ message: '用户名必须是 String 类型' })
  @IsNotEmpty({ message: '用户名不能为空' })
  @MaxLength(24, { message: '用户名长度不能超过 24 个字符' })
  readonly accountName: string;
}

/** The body of POST /user/login. */
export class LoginDTO {
  @ApiPropertyOptional({ description: '用户名', example: 'test' })
  @IsOptional()
  @IsString({ message: '用户名必须是 String 类型' })
  readonly username?: string;

  @ApiPropertyOptional({ description: '用户名（username 的别名）', example: 'test' })
  @IsOptional()
  @IsString({ message: '用户名必须是 String 类型' })
  readonly accountName?: string;

  @ApiProperty({ description: '密码', example: '123456' })
  @IsString({ message: '密码必须是 String 类型' })
  @IsNotEmpty({ message: '密码不能为空' })
  readonly password: string;
}

/** The body POST /user/login answers with. */
export class LoginResponseDTO {
  @ApiProperty({ description: '200 表示成功', example: 200 })
  code: number;

  @ApiProperty({ description: '签发的 token', example: 'eyJhbGciOiJIUzI1NiIs...' })
  token: string;

  @ApiProperty({ description: '提示信息', example: '登录成功' })
  msg: string;
}
