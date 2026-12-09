import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Request } from 'express';

import { UserRole } from '../logical/user/models/admin-user.model.js';

/** The user the JWT strategy puts on the request. */
interface AuthenticatedUser {
  userId: number;
  username: string;
  role: UserRole;
}

@Injectable()
export class RbacGuard implements CanActivate {
  // role[用户角色]: 0-超级管理员 | 1-管理员 | 2-开发&测试&运营 | 3-普通用户（只能查看）
  constructor(private readonly role: UserRole) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthenticatedUser | undefined;

    // No user means the JWT guard did not run: this route is not protected.
    if (!user || typeof user.role !== 'number') {
      throw new ForbiddenException('对不起，您无权操作');
    }

    // The smaller the number, the more rights the role has: 0 is the super
    // admin, 3 the read-only user.
    if (user.role > this.role) {
      throw new ForbiddenException('对不起，您无权操作');
    }
    return true;
  }
}
