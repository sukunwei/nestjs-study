import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './../src/app.module.js';

describe('Swagger document (e2e)', () => {
  let app: INestApplication;
  let document: OpenAPIObject;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // The same prefix main.ts sets: the document has to look like the one
    // the running app serves.
    app.setGlobalPrefix('nest-zero-to-one');
    await app.init();

    const options = new DocumentBuilder()
      .addBearerAuth()
      .setTitle('Nest zero to one')
      .setDescription('The nest-zero-to-one API description')
      .setVersion('1.0')
      .addTag('user')
      .addTag('commodity')
      .build();
    document = SwaggerModule.createDocument(app, options);
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists every route of the app', () => {
    expect(Object.keys(document.paths)).toEqual(
      expect.arrayContaining([
        '/nest-zero-to-one/user/login',
        '/nest-zero-to-one/user/register',
        '/nest-zero-to-one/commodity/list',
        '/nest-zero-to-one/commodity/create',
        '/nest-zero-to-one/commodity/update',
        '/nest-zero-to-one/commodity/delete',
      ]),
    );
  });

  it('groups the routes by tag', () => {
    expect(document.tags?.map((tag) => tag.name)).toEqual(
      expect.arrayContaining(['user', 'commodity']),
    );
  });

  it('marks the protected routes as needing a bearer token', () => {
    const remove = document.paths['/nest-zero-to-one/commodity/delete'].post;

    expect(remove.security).toEqual([{ bearer: [] }]);
  });

  it('leaves the login route open', () => {
    const login = document.paths['/nest-zero-to-one/user/login'].post;

    expect(login.security).toBeUndefined();
  });

  it('documents the fields of the DTOs', () => {
    const schema = document.components.schemas.RegisterInfoDTO as {
      properties: Record<string, { description?: string; example?: unknown }>;
      required?: string[];
    };

    expect(schema.properties.accountName.description).toBe('用户名');
    expect(schema.properties.accountName.example).toBe('koa2');
    expect(schema.required).toContain('accountName');
  });

  it('marks the optional fields as not required', () => {
    const schema = document.components.schemas.RegisterInfoDTO as { required?: string[] };

    expect(schema.required).not.toContain('mobile');
  });
});
