import { BadRequestException, Body, Controller, Get, Post, UseGuards, UsePipes } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { AuthService } from '../auth/auth.service.js';
import { ValidationPipe } from '../../pipe/validation.pipe.js';
import { FindOneUserDTO, LoginDTO, LoginResponseDTO, RegisterInfoDTO } from './user.dto.js';
import { UserService } from './user.service.js';

@ApiTags('user') // 添加 接口标签 装饰器
@Controller('user')
export class UserController {
  constructor(private readonly authService: AuthService, private readonly usersService: UserService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @UsePipes(ValidationPipe)
  @Post('find-one')
  findOne(@Body() body: FindOneUserDTO) {
    return this.usersService.findOne(body.accountName.trim());
  }

  // JWT验证 - Step 1: 用户请求登录
  @UsePipes(ValidationPipe)
  @Post('login')
  @ApiBody({ description: '用户登录', type: LoginDTO })
  @ApiOkResponse({ description: '登录成功，返回 token', type: LoginResponseDTO })
  async login(@Body() body: LoginDTO) {
    // The DTO cannot say "one of these two": that is a rule of the route.
    const username = body.username ?? body.accountName;
    if (!username || username.trim() === '') {
      throw new BadRequestException('username and password are required');
    }
    const authResult = await this.authService.validateUser(username.trim(), body.password);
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

  @ApiBearerAuth() // Swagger 的 JWT 验证
  @UseGuards(AuthGuard('jwt')) // 使用 'JWT' 进行验证
  @UsePipes(ValidationPipe) // 使用管道验证
  @Post('register')
  async register(@Body() body: RegisterInfoDTO) {
    return await this.usersService.register(body);
  }
}
