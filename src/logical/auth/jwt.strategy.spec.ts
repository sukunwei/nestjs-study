import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

import { RedisService } from '../../database/redis.js';
import { JwtStrategy, readBearerToken } from './jwt.strategy.js';

describe('JwtStrategy', () => {
  const get = vi.fn();
  const initRedis = vi.fn();
  const config = { get: vi.fn().mockReturnValue('a-secret') } as unknown as ConfigService;

  const request = {
    headers: { authorization: 'Bearer a.jwt.token' },
  } as unknown as Request;

  beforeEach(() => {
    vi.clearAllMocks();
    initRedis.mockResolvedValue({ get });
  });

  function strategy() {
    return new JwtStrategy(config, { initRedis } as unknown as RedisService);
  }

  describe('readBearerToken', () => {
    it('reads the token out of the header', () => {
      expect(readBearerToken(request)).toBe('a.jwt.token');
    });

    it('has no token without the header', () => {
      expect(readBearerToken({ headers: {} } as unknown as Request)).toBeUndefined();
    });

    it('ignores another scheme', () => {
      const other = { headers: { authorization: 'Basic dXNlcjpwYXNz' } } as unknown as Request;

      expect(readBearerToken(other)).toBeUndefined();
    });
  });

  describe('validate', () => {
    it('lets the token through when it is the one Redis holds', async () => {
      get.mockResolvedValue('a.jwt.token');

      const user = await strategy().validate(request, { sub: 1, username: 'Kid', role: 3 });

      expect(get).toHaveBeenCalledWith('1-Kid');
      expect(user).toEqual({ userId: 1, username: 'Kid', realName: undefined, role: 3 });
    });

    it('pushes out a token that is not the one Redis holds', async () => {
      // The account logged in again: Redis holds the new token.
      get.mockResolvedValue('a.newer.token');

      await expect(
        strategy().validate(request, { sub: 1, username: 'Kid', role: 3 }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('pushes out a token when Redis has nothing for the account', async () => {
      get.mockResolvedValue(null);

      await expect(
        strategy().validate(request, { sub: 1, username: 'Kid', role: 3 }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
