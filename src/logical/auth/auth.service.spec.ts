import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { encryptPassword } from '../../utils/cryptogram.js';
import { UserService } from '../user/user.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const findOneForLogin = vi.fn();
  const sign = vi.fn();

  const salt = 'a1b2c3';
  const row = {
    userId: 1,
    accountName: 'Kid',
    realName: 'Kid',
    mobile: '13800000000',
    role: 3,
    passwd: encryptPassword('123456', salt),
    passwdSalt: salt,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: { findOneForLogin } },
        { provide: JwtService, useValue: { sign } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('accepts the right password', async () => {
    findOneForLogin.mockResolvedValue(row);

    const result = await service.validateUser('Kid', '123456');

    expect(result.code).toBe(1);
    expect(result.user?.accountName).toBe('Kid');
  });

  it('rejects a wrong password', async () => {
    findOneForLogin.mockResolvedValue(row);

    const result = await service.validateUser('Kid', 'wrong');

    expect(result.code).toBe(2);
    expect(result.user).toBeNull();
  });

  it('reports 查无此人 for an account that does not exist', async () => {
    findOneForLogin.mockResolvedValue(null);

    const result = await service.validateUser('nobody', '123456');

    expect(result.code).toBe(3);
    expect(result.user).toBeNull();
  });

  it('signs a token with the account name and the user id', async () => {
    sign.mockReturnValue('a.jwt.token');

    const result = await service.certificate(row);

    expect(sign).toHaveBeenCalledWith({
      username: 'Kid',
      sub: 1,
      realName: 'Kid',
      role: 3,
    });
    expect(result).toEqual({ code: 200, data: { token: 'a.jwt.token' }, msg: '登录成功' });
  });
});
