import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';

import { AuthService } from './auth.service.js';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super();
  }

  async validate(username: string, password: string): Promise<any> {
    const result = await this.authService.validateUser(username, password);
    // validateUser answers with a code, it never returns nothing.
    if (result.code !== 1) {
      throw new UnauthorizedException();
    }
    return result.user;
  }
}
