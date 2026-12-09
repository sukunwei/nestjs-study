import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test, TestingModule } from '@nestjs/testing';

import { AdminUser, UserRole, UserStatus } from './models/admin-user.model.js';
import { UserService } from './user.service.js';

describe('UserService', () => {
  let service: UserService;
  const query = vi.fn();
  const findAll = vi.fn();

  const row = {
    userId: 1,
    accountName: 'Kid',
    realName: 'Kid',
    mobile: '13800000000',
    role: UserRole.Regular,
    userStatus: UserStatus.Active,
    createTime: new Date('2026-12-08T00:00:00.000Z'),
    updateTime: new Date('2026-12-08T00:00:00.000Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getModelToken(AdminUser), useValue: { findAll } },
        { provide: getConnectionToken(), useValue: { query } },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('binds the account name as a parameter instead of pasting it into the SQL', async () => {
    query.mockResolvedValue([row]);

    await service.findOne('Kid');

    const [sql, options] = query.mock.calls[0];
    expect(sql).toContain(':username');
    expect(sql).not.toContain("'Kid'");
    expect(options.replacements).toEqual({ username: 'Kid' });
  });

  it('returns the user when there is one', async () => {
    query.mockResolvedValue([row]);

    const result = await service.findOne('Kid');

    expect(result.code).toBe(200);
    expect(result.data?.user.accountName).toBe('Kid');
  });

  it('never selects the password or the salt', async () => {
    query.mockResolvedValue([row]);

    await service.findOne('Kid');

    const [sql] = query.mock.calls[0];
    expect(sql).not.toContain('passwd');
  });

  it('returns 600 when the user does not exist', async () => {
    query.mockResolvedValue([]);

    const result = await service.findOne('nobody');

    expect(result.code).toBe(600);
    expect(result.msg).toBe('查无此人');
    expect(result.data).toBeUndefined();
  });

  it('returns 503 without leaking the error when the query fails', async () => {
    query.mockRejectedValue(new Error('connection lost'));

    const result = await service.findOne('Kid');

    expect(result.code).toBe(503);
    expect(result.msg).toBe('Service error');
  });

  it('lists only the active users, newest first', async () => {
    findAll.mockResolvedValue([row]);

    const result = await service.findAll();

    expect(findAll).toHaveBeenCalledWith({
      where: { userStatus: UserStatus.Active },
      order: [['userId', 'DESC']],
    });
    expect(result).toHaveLength(1);
  });

  it('reads the login row with the credentials and only for an active user', async () => {
    query.mockResolvedValue([{ ...row, passwd: 'hash', passwdSalt: 'salt' }]);

    const result = await service.findOneForLogin('Kid');

    const [sql, options] = query.mock.calls[0];
    expect(sql).toContain('user_status = 1');
    expect(options.replacements).toEqual({ accountName: 'Kid' });
    expect(result?.passwd).toBe('hash');
  });

  it('answers with null when there is no such user', async () => {
    query.mockResolvedValue([]);

    await expect(service.findOneForLogin('nobody')).resolves.toBeNull();
  });

  describe('register', () => {
    const body = {
      accountName: 'Kid',
      realName: 'Kid',
      password: '123456',
      repassword: '123456',
      mobile: '13800000000',
    };

    it('rejects the request when a field is missing', async () => {
      const result = await service.register({ ...body, realName: '' });

      expect(result).toEqual({ code: 400, msg: '账号、姓名和密码不能为空' });
      expect(query).not.toHaveBeenCalled();
    });

    it('rejects the request when the two passwords differ', async () => {
      const result = await service.register({ ...body, repassword: '654321' });

      expect(result).toEqual({ code: 400, msg: '两次密码输入不一致' });
      expect(query).not.toHaveBeenCalled();
    });

    it('binds every value as a parameter instead of pasting it into the SQL', async () => {
      query.mockResolvedValue([1, 0]);

      await service.register(body);

      const [sql, options] = query.mock.calls[0];
      expect(sql).toContain(':accountName');
      expect(sql).not.toContain('Kid');
      expect(options.replacements).toMatchObject({
        accountName: 'Kid',
        realName: 'Kid',
        mobile: '13800000000',
      });
    });

    it('registers the user', async () => {
      query.mockResolvedValue([1, 0]);

      const result = await service.register(body);

      expect(result).toEqual({ code: 200, msg: 'Success' });
    });

    it('defaults the mobile number when it is not given', async () => {
      query.mockResolvedValue([1, 0]);

      await service.register({ ...body, mobile: undefined });

      const [, options] = query.mock.calls[0];
      expect(options.replacements.mobile).toBe('0');
    });

    it('reports 用户已存在 when the account name is taken', async () => {
      query.mockRejectedValue(
        Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY', errno: 1062 }),
      );

      const result = await service.register(body);

      expect(result).toEqual({ code: 400, msg: '用户已存在' });
    });

    it('reports 503 without leaking the error when the insert fails', async () => {
      query.mockRejectedValue(new Error('connection lost'));

      const result = await service.register(body);

      expect(result).toEqual({ code: 503, msg: 'Service error' });
    });
  });
});
