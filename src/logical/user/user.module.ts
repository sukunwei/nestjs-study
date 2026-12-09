import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { AdminUser } from './models/admin-user.model.js';
import { UserService } from './user.service.js';

@Module({
  imports: [SequelizeModule.forFeature([AdminUser])],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
