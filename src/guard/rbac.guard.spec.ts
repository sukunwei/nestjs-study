import { ExecutionContext, ForbiddenException } from '@nestjs/common';

import { UserRole } from '../logical/user/models/admin-user.model.js';
import { RbacGuard } from './rbac.guard.js';

describe('RbacGuard', () => {
  function contextFor(user: unknown) {
    return {
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;
  }

  it('should be defined', () => {
    expect(new RbacGuard(UserRole.Regular)).toBeDefined();
  });

  it('lets a user with enough rights through', () => {
    const guard = new RbacGuard(UserRole.Developer);

    expect(guard.canActivate(contextFor({ role: UserRole.Developer }))).toBe(true);
  });

  it('lets a user with more rights through', () => {
    const guard = new RbacGuard(UserRole.Developer);

    // The super admin (0) has more rights than the developer (2).
    expect(guard.canActivate(contextFor({ role: UserRole.SuperAdmin }))).toBe(true);
  });

  it('stops a user with fewer rights', () => {
    const guard = new RbacGuard(UserRole.Developer);

    expect(() => guard.canActivate(contextFor({ role: UserRole.Regular }))).toThrow(
      ForbiddenException,
    );
  });

  it('stops a request without a user', () => {
    const guard = new RbacGuard(UserRole.Regular);

    expect(() => guard.canActivate(contextFor(undefined))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor({}))).toThrow(ForbiddenException);
  });
});
