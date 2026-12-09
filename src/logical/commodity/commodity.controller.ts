import { Body, Controller, Post, Request, UseGuards, UsePipes } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { RbacGuard } from '../../guard/rbac.guard.js';
import { ValidationPipe } from '../../pipe/validation.pipe.js';
import { UserRole } from '../user/models/admin-user.model.js';
import {
  CreateCommodityDTO,
  DeleteCommodityDTO,
  FindOneCommodityDTO,
  QueryCommodityListDTO,
  UpdateCommodityDTO,
} from './commodity.dto.js';
import { CommodityService } from './commodity.service.js';

@ApiTags('commodity') // 添加 接口标签 装饰器
@Controller('commodity')
export class CommodityController {
  constructor(private readonly commodityService: CommodityService) {}

  // 查询商品列表：谁都能看
  @ApiBearerAuth()
  @UseGuards(new RbacGuard(UserRole.Regular))
  @UseGuards(AuthGuard('jwt'))
  @UsePipes(ValidationPipe)
  @Post('list')
  async queryCommodityList(@Body() body: QueryCommodityListDTO) {
    return await this.commodityService.queryCommodityList(body);
  }

  // 查询单个商品：谁都能看
  @ApiBearerAuth()
  @UseGuards(new RbacGuard(UserRole.Regular))
  @UseGuards(AuthGuard('jwt'))
  @UsePipes(ValidationPipe)
  @Post('find-one')
  async findOneCommodity(@Body() body: FindOneCommodityDTO) {
    return await this.commodityService.findOneCommodity(body);
  }

  // 新建商品：开发&测试&运营以上
  @ApiBearerAuth()
  @UseGuards(new RbacGuard(UserRole.Developer))
  @UseGuards(AuthGuard('jwt'))
  @UsePipes(ValidationPipe)
  @Post('create')
  async createCommodity(@Body() body: CreateCommodityDTO, @Request() req: { user: { username: string } }) {
    return await this.commodityService.createCommodity(body, req.user.username);
  }

  // 修改商品：开发&测试&运营以上
  @ApiBearerAuth()
  @UseGuards(new RbacGuard(UserRole.Developer))
  @UseGuards(AuthGuard('jwt'))
  @UsePipes(ValidationPipe)
  @Post('update')
  async updateCommodity(@Body() body: UpdateCommodityDTO, @Request() req: { user: { username: string } }) {
    return await this.commodityService.updateCommodity(body, req.user.username);
  }

  // 删除商品：管理员以上
  @ApiBearerAuth()
  @UseGuards(new RbacGuard(UserRole.Admin))
  @UseGuards(AuthGuard('jwt'))
  @UsePipes(ValidationPipe)
  @Post('delete')
  async deleteCommodity(@Body() body: DeleteCommodityDTO) {
    return await this.commodityService.deleteCommodity(body);
  }
}
