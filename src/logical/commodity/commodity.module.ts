import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { CommodityController } from './commodity.controller.js';
import { CommodityService } from './commodity.service.js';
import { Commodity } from './models/commodity.model.js';

@Module({
  imports: [SequelizeModule.forFeature([Commodity])],
  controllers: [CommodityController],
  providers: [CommodityService],
})
export class CommodityModule {}
