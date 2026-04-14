import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  it('POST /auth/dev-login then GET /auth/me', async () => {
    const phone = '13800138000';
    const login = await request(app.getHttpServer())
      .post('/auth/dev-login')
      .send({ phone })
      .expect(200);

    expect(login.body.access_token).toBeDefined();
    expect(login.body.user.phone).toBe(phone);

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.access_token}`)
      .expect(200);

    expect(me.body.phone).toBe(phone);
    expect(me.body.id).toBe(login.body.user.id);
  });

  afterEach(async () => {
    await app.close();
  });
});
