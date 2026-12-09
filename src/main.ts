import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('nest-zero-to-one'); // 全局路由前缀

  // 配置 Swagger: the UI is only served outside production, so the whole API
  // surface is not public there.
  if (process.env.NODE_ENV !== 'production') {
    const options = new DocumentBuilder()
      .addBearerAuth() // 开启 BearerAuth 授权认证
      .setTitle('Nest zero to one')
      .setDescription('The nest-zero-to-one API description')
      .setVersion('1.0')
      .addTag('user')
      .addTag('commodity')
      .build();
    const document = SwaggerModule.createDocument(app, options);
    SwaggerModule.setup('api-doc', app, document);
  }

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
