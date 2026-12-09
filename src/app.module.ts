import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { SequelizeModule } from '@nestjs/sequelize';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CommodityModule } from './logical/commodity/commodity.module.js';
import { HttpExceptionFilter } from './filter/http-exception/http-exception.filter.js';
import { TransformInterceptor } from './interceptor/transform/transform.interceptor.js';
import { LoggerMiddleware } from './middleware/logger/logger.middleware.js';
import { UserController } from './logical/user/user.controller.js';
import { sequelizeOptions } from './database/sequelize.js';
import { UserModule } from './logical/user/user.module.js';
import { AuthModule } from './logical/auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true }),
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...sequelizeOptions(config),
        autoLoadModels: true,
        // The schema is owned by the SQL migrations. Synchronizing would let
        // Sequelize alter the tables, and it drops columns it does not know.
        synchronize: false,
        logging: config.get<string>('DATABASE_LOGGING') === 'true' ? console.log : false,
      }),
    }),
    UserModule,
    AuthModule,
    CommodityModule,
  ],
  // The controllers live here because they need a provider from each module:
  // UserService from UserModule, AuthService from AuthModule.
  controllers: [AppController, UserController],
  // AuthService is provided by AuthModule: it needs the JwtService, and only
  // AuthModule imports JwtModule.
  providers: [
    AppService,
    // The interceptor answers every route, so it is registered globally.
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    // The filter answers every error the same way.
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  /**
   * The middleware is registered here, not with app.use() in main.ts: app.use()
   * takes a plain function, and a NestMiddleware is an object with a use()
   * method. Nest builds the instance itself, so it can inject.
   */
  configure(consumer: MiddlewareConsumer) {
    // '{*path}' and not '*': the router uses path-to-regexp v8, where a bare
    // '*' is no longer a wildcard.
    consumer.apply(LoggerMiddleware).forRoutes('{*path}');
  }
}
