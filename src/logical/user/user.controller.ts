import { BadRequestException, Body, Controller, UseGuards, Get, Post } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from '../auth/auth.service.js';
import { type RegisterRequest, UserService } from './user.service.js';

@Controller('user')
export class UserController {
  constructor(private readonly authService: AuthService, private readonly usersService: UserService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Post('find-one')
  findOne(@Body() body: { accountName?: string }) {
    const accountName = body?.accountName;
    if (typeof accountName !== 'string' || accountName.trim() === '') {
      throw new BadRequestException('accountName is required');
    }
    return this.usersService.findOne(accountName.trim());
  }

  // JWT验证 - Step 1: 用户请求登录
  @Post('login')
  async login(@Body() body: { username?: string; accountName?: string; password?: string }) {
    const username = body?.username ?? body?.accountName;
    const password = body?.password;
    if (typeof username !== 'string' || username.trim() === '' || typeof password !== 'string' || password === '') {
      throw new BadRequestException('username and password are required');
    }
    const authResult = await this.authService.validateUser(username.trim(), password);
    switch (authResult.code) {
      case 1:
        return this.authService.certificate(authResult.user!);
      case 2:
        return {
          code: 600,
          msg: `账号或密码不正确`,
        };
      default:
        return {
          code: 600,
          msg: `查无此人`,
        };
    }
  }

  @UseGuards(AuthGuard('jwt')) // 使用 'JWT' 进行验证
  @Post('register')
  async register(@Body() body: RegisterRequest) {
    return await this.usersService.register(body);
  }
}
