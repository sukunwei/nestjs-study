import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';

describe('POST /commodity/find-one (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // The same prefix main.ts sets.
    app.setGlobalPrefix('nest-zero-to-one');
    await app.init();

    const login = await request(app.getHttpServer())
      .post('/nest-zero-to-one/user/login')
      .send({ username: 'test', password: '123456' })
      .expect(201);
    token = login.body.data.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers the commodity', async () => {
    const list = await request(app.getHttpServer())
      .post('/nest-zero-to-one/commodity/list')
      .set('Authorization', `Bearer ${token}`)
      .send({ pageIndex: 1, pageSize: 1 })
      .expect(201);

    const id = list.body.data.commodityList[0].id;

    const found = await request(app.getHttpServer())
      .post('/nest-zero-to-one/commodity/find-one')
      .set('Authorization', `Bearer ${token}`)
      .send({ id })
      .expect(201);

    expect(found.body.code).toBe(200);
    expect(found.body.data.commodity.id).toBe(id);
    expect(found.body.data.commodity.name).toBe(list.body.data.commodityList[0].name);
  });

  it('says there is no such commodity', async () => {
    const response = await request(app.getHttpServer())
      .post('/nest-zero-to-one/commodity/find-one')
      .set('Authorization', `Bearer ${token}`)
      .send({ id: 999999 })
      .expect(404);

    expect(response.body.message).toContain('不存在');
  });

  it('refuses a request without a session', async () => {
    await request(app.getHttpServer())
      .post('/nest-zero-to-one/commodity/find-one')
      .send({ id: 1 })
      .expect(401);
  });

  it('refuses a body without an id', async () => {
    await request(app.getHttpServer())
      .post('/nest-zero-to-one/commodity/find-one')
      .set('Authorization', `Bearer ${token}`)
      .send({ id: 'not a number' })
      .expect(400);
  });
});
