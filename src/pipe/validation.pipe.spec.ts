import { BadRequestException } from '@nestjs/common';

import { RegisterInfoDTO } from '../logical/user/user.dto.js';
import { ValidationPipe } from './validation.pipe.js';

describe('ValidationPipe', () => {
  let pipe: ValidationPipe;

  const metadata = (metatype?: unknown) =>
    ({ type: 'body', metatype, data: undefined }) as never;

  beforeEach(() => {
    pipe = new ValidationPipe();
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('lets a valid body through', async () => {
    const body = {
      accountName: 'Kid',
      realName: 'Kid',
      password: '123456',
      repassword: '123456',
      mobile: '13800000000',
    };

    const result = await pipe.transform(body, metadata(RegisterInfoDTO));

    expect(result).toMatchObject(body);
  });

  it('rejects a body with a missing field', async () => {
    const body = { accountName: '', realName: 'Kid', password: '123456', repassword: '123456' };

    await expect(pipe.transform(body, metadata(RegisterInfoDTO))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects a field of the wrong type', async () => {
    const body = {
      accountName: 'Kid',
      realName: 123,
      password: '123456',
      repassword: '123456',
    };

    await expect(pipe.transform(body, metadata(RegisterInfoDTO))).rejects.toThrow(
      /真实姓名必须是 String 类型/,
    );
  });

  it('rejects a mobile number that is not a mobile number', async () => {
    const body = {
      accountName: 'Kid',
      realName: 'Kid',
      password: '123456',
      repassword: '123456',
      mobile: '123',
    };

    await expect(pipe.transform(body, metadata(RegisterInfoDTO))).rejects.toThrow(
      /手机号格式不正确/,
    );
  });

  it('drops the fields the DTO does not declare', async () => {
    const body = {
      accountName: 'Kid',
      realName: 'Kid',
      password: '123456',
      repassword: '123456',
      // A client must not be able to send its own role.
      role: 0,
    };

    const result = (await pipe.transform(body, metadata(RegisterInfoDTO))) as Record<string, unknown>;

    expect(result).not.toHaveProperty('role');
    expect(result.accountName).toBe('Kid');
  });

  it('lets a body without a metatype through', async () => {
    const value = { anything: true };

    await expect(pipe.transform(value, metadata(undefined))).resolves.toBe(value);
    await expect(pipe.transform(value, metadata(String))).resolves.toBe(value);
  });

  it('reports every broken field, not only the first one', async () => {
    const body = { accountName: '', realName: '', password: '', repassword: '' };

    const error = await pipe.transform(body, metadata(RegisterInfoDTO)).catch((e: Error) => e);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).message).toContain('用户名不能为空');
    expect((error as BadRequestException).message).toContain('真实姓名不能为空');
    expect((error as BadRequestException).message).toContain('密码不能为空');
  });
});
