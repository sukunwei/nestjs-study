import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/sequelize';
import type { Sequelize } from 'sequelize';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';

describe('POST /user/register (e2e)', () => {
  let app: INestApplication<App>;
  let accountName: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // The same prefix main.ts sets.
    app.setGlobalPrefix('nest-zero-to-one');
    await app.init();

    accountName = `e2e-${Date.now()}`;
  });

  afterAll(async () => {
    // Take the account the test made away again.
    const sequelize = app.get<Sequelize>(getConnectionToken());
    await sequelize.query('DELETE FROM admin_user WHERE account_name = :accountName', {
      replacements: { accountName },
    });
    await app.close();
  });

  it('creates an account without a session', async () => {
    const response = await request(app.getHttpServer())
      .post('/nest-zero-to-one/user/register')
      .send({
        accountName,
        realName: 'E2E 用户',
        password: 'a123456',
        repassword: 'a123456',
      })
      .expect(201);

    expect(response.body.code).toBe(200);
    expect(response.body.msg).toBe('Success');
  });

  it('creates an account that is a read-only user', async () => {
    const users = await request(app.getHttpServer())
      .get('/nest-zero-to-one/user')
      .expect(200);

    const created = users.body.find((user: { accountName: string }) => user.accountName === accountName);

    expect(created).toBeDefined();
    // 3 is 普通用户（只能查看）
    expect(created.role).toBe(3);
  });

  it('says the account exists already the second time', async () => {
    const response = await request(app.getHttpServer())
      .post('/nest-zero-to-one/user/register')
      .send({
        accountName,
        realName: 'E2E 用户',
        password: 'a123456',
        repassword: 'a123456',
      })
      .expect(201);

    expect(response.body.code).toBe(400);
    expect(response.body.msg).toBe('用户已存在');
  });
});
