// src/logical/auth/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';

import { RedisService } from '../../database/redis.js';
import { getJwtSecret, sessionKey } from './constants.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly redis: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(config),
      // The request comes first, so the strategy can read the token itself.
      passReqToCallback: true,
    });
  }

  // JWT验证 - Step 4: 被守卫调用
  async validate(request: Request, payload: any) {
    // The token in the header has to be the one Redis holds: when the same
    // account logs in again, Redis holds the new token and the old one is
    // out.
    const token = readBearerToken(request);
    const redis = await this.redis.initRedis('JwtStrategy.validate');
    const cached = await redis.get(sessionKey(payload.sub, payload.username));

    if (!token || !cached || token !== cached) {
      throw new UnauthorizedException('您的账号在其他地方登录，请重新登录');
    }

    return { userId: payload.sub, username: payload.username, realName: payload.realName, role: payload.role };
  }
}

/** The token of the Authorization header: "Bearer xxx" -> "xxx". */
export function readBearerToken(request: Request): string | undefined {
  const authorization = request.headers.authorization;
  if (!authorization) return undefined;
  const [scheme, token] = authorization.split(' ');
  return scheme?.toLowerCase() === 'bearer' ? token : undefined;
}
