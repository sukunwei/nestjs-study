import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from '../auth/auth.service.js';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

describe('UserController', () => {
  let controller: UserController;
  const usersService = { findOne: vi.fn(), findAll: vi.fn(), register: vi.fn() };
  const authService = { validateUser: vi.fn(), certificate: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        { provide: UserService, useValue: usersService },
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('finds a user by account name', async () => {
    usersService.findOne.mockResolvedValue({ userId: 1, accountName: 'Kid' });

    await controller.findOne({ accountName: 'Kid' });

    expect(usersService.findOne).toHaveBeenCalledWith('Kid');
  });

  it('rejects a request without an account name', () => {
    expect(() => controller.findOne({})).toThrow(BadRequestException);
    expect(() => controller.findOne({ accountName: '  ' })).toThrow(BadRequestException);
  });

  describe('login', () => {
    it('signs a token when the password is right', async () => {
      authService.validateUser.mockResolvedValue({ code: 1, user: { userId: 1, accountName: 'Kid' } });
      authService.certificate.mockReturnValue({ code: 200, data: { token: 'a.jwt.token' } });

      const result = await controller.login({ username: 'Kid', password: '123456' });

      expect(authService.validateUser).toHaveBeenCalledWith('Kid', '123456');
      expect(result).toEqual({ code: 200, data: { token: 'a.jwt.token' } });
    });

    it('answers 账号或密码不正确 when the password is wrong', async () => {
      authService.validateUser.mockResolvedValue({ code: 2, user: null });

      const result = await controller.login({ username: 'Kid', password: 'wrong' });

      expect(result).toEqual({ code: 600, msg: '账号或密码不正确' });
    });

    it('answers 查无此人 for an account that does not exist', async () => {
      authService.validateUser.mockResolvedValue({ code: 3, user: null });

      const result = await controller.login({ username: 'nobody', password: '123456' });

      expect(result).toEqual({ code: 600, msg: '查无此人' });
    });

    it('rejects a request without a username or a password', async () => {
      await expect(controller.login({ password: '123456' })).rejects.toThrow(BadRequestException);
      await expect(controller.login({ username: 'Kid' })).rejects.toThrow(BadRequestException);
    });
  });
});
