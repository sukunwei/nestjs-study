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
  @IsString({ message: '用户名必须是 String 类型' })
  @IsNotEmpty({ message: '用户名不能为空' })
  @MaxLength(24, { message: '用户名长度不能超过 24 个字符' })
  readonly accountName: string;

  @IsString({ message: '真实姓名必须是 String 类型' })
  @IsNotEmpty({ message: '真实姓名不能为空' })
  @MaxLength(20, { message: '真实姓名长度不能超过 20 个字符' })
  readonly realName: string;

  @IsString({ message: '密码必须是 String 类型' })
  @IsNotEmpty({ message: '密码不能为空' })
  readonly password: string;

  @IsString({ message: '重复密码必须是 String 类型' })
  @IsNotEmpty({ message: '重复密码不能为空' })
  readonly repassword: string;

  // The column is varchar(15), so the mobile number is a string. An empty
  // one means "no mobile number": the service stores '0' then.
  @ValidateIf((dto: RegisterInfoDTO) => dto.mobile !== undefined && dto.mobile !== '')
  @IsString({ message: '手机号必须是 String 类型' })
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  readonly mobile?: string;
}

/** The body of POST /user/find-one. */
export class FindOneUserDTO {
  @IsString({ message: '用户名必须是 String 类型' })
  @IsNotEmpty({ message: '用户名不能为空' })
  @MaxLength(24, { message: '用户名长度不能超过 24 个字符' })
  readonly accountName: string;
}

/** The body of POST /user/login. */
export class LoginDTO {
  @IsOptional()
  @IsString({ message: '用户名必须是 String 类型' })
  readonly username?: string;

  @IsOptional()
  @IsString({ message: '用户名必须是 String 类型' })
  readonly accountName?: string;

  @IsString({ message: '密码必须是 String 类型' })
  @IsNotEmpty({ message: '密码不能为空' })
  readonly password: string;
}
