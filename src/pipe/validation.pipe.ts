import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { Logger } from '../utils/log4js.js';

/** The types that carry no rules: there is nothing to validate on them. */
const BUILT_IN_TYPES: Function[] = [String, Boolean, Number, Array, Object, Date];

@Injectable()
export class ValidationPipe implements PipeTransform {
  async transform(value: unknown, { metatype }: ArgumentMetadata) {
    if (!metatype || !this.toValidate(metatype)) {
      // 如果没有传入验证规则，则不验证，直接返回数据
      return value;
    }

    // 将对象转换为 Class 实例来验证
    const object = plainToInstance(metatype, value ?? {});
    const errors = await validate(object, {
      // 丢掉 DTO 里没有定义的字段：客户端不能塞 role 之类的字段进来
      whitelist: true,
      forbidNonWhitelisted: false,
    });
    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      const msg = messages.join('; ');
      // 只记错误信息，不记整个 body：里面有密码
      Logger.error(`Validation failed: ${msg}`);
      throw new BadRequestException(`Validation failed: ${msg}`);
    }
    return object;
  }

  private toValidate(metatype: Function): boolean {
    return !BUILT_IN_TYPES.includes(metatype);
  }
}
