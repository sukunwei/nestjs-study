// src/logical/auth/auth.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { RedisService } from '../../database/redis.js';
import { encryptPassword } from '../../utils/cryptogram.js';
import { type LoginUserRow, UserService } from '../user/user.service.js';
import { sessionKey, TOKEN_TTL_SECONDS } from './constants.js';

/** What validateUser answers with: 1 = ok, 2 = wrong password, 3 = no such user. */
export interface ValidateUserResult {
  code: 1 | 2 | 3;
  user: LoginUserRow | null;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UserService,
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
  ) {}

  // JWT验证 - Step 2: 校验用户信息
  async validateUser(username: string, password: string): Promise<ValidateUserResult> {
    const user = await this.usersService.findOneForLogin(username);
    if (!user) {
      // 查无此人
      return {
        code: 3,
        user: null,
      };
    }
    // 通过密码盐，加密传参，再与数据库里的比较，判断是否相等
    const hashPassword = encryptPassword(password, user.passwdSalt);
    if (hashPassword === user.passwd) {
      // 密码正确
      return {
        code: 1,
        user,
      };
    }
    // 密码错误
    return {
      code: 2,
      user: null,
    };
  }

  // JWT验证 - Step 3: 处理 jwt 签证
  async certificate(user: LoginUserRow) {
    const payload = {
      username: user.accountName,
      sub: user.userId,
      realName: user.realName,
      role: user.role,
    };
    try {
      const token = this.jwtService.sign(payload);
      // 将用户信息和 token 存入 redis，并设置失效时间: the next login writes
      // the same key, so the token before it stops working.
      const redis = await this.redis.initRedis('auth.certificate');
      await redis.setEx(sessionKey(user.userId, user.accountName), TOKEN_TTL_SECONDS, token);
      return {
        code: 200,
        data: {
          token,
        },
        msg: `登录成功`,
      };
    } catch (error) {
      this.logger.error(
        'certificate failed',
        error instanceof Error ? error.stack : String(error),
      );
      return {
        code: 600,
        msg: `签发 token 失败`,
      };
    }
  }
}
