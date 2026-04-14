import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Booking flow (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();

    const login = await request(app.getHttpServer())
      .post('/auth/dev-login')
      .send({ phone: '13900000007' })
      .expect(200);
    token = login.body.access_token;
  });

  it('孩子 → 课时包 → 课节 → 预约 → 核销后余额减 1', async () => {
    const child = await request(app.getHttpServer())
      .post('/children')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '测试娃' })
      .expect(201);

    const pkg = await request(app.getHttpServer())
      .post('/lesson-packages')
      .set('Authorization', `Bearer ${token}`)
      .send({ totalCredits: 5 })
      .expect(201);

    expect(pkg.body.remainingCredits).toBe(5);

    const starts = new Date(Date.now() + 86400000).toISOString();
    const ends = new Date(Date.now() + 86400000 + 3600000).toISOString();

    const session = await request(app.getHttpServer())
      .post('/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: '测试课',
        startsAt: starts,
        endsAt: ends,
        capacity: 3,
        teacherName: '老师',
      })
      .expect(201);

    const booking = await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        sessionId: session.body.id,
        childId: child.body.id,
        packageId: pkg.body.id,
      })
      .expect(201);

    const complete = await request(app.getHttpServer())
      .post(`/bookings/${booking.body.id}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .expect(201);

    expect(complete.body.status).toBe('COMPLETED');
    expect(complete.body.lessonPackage.remainingCredits).toBe(4);

    const list = await request(app.getHttpServer())
      .get('/lesson-packages')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const found = list.body.find((p: { id: string }) => p.id === pkg.body.id);
    expect(found.remainingCredits).toBe(4);
  });

  it('幂等核销：相同 Idempotency-Key 不重复扣课时', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/dev-login')
      .send({ phone: '13900000008' })
      .expect(200);
    const t = login.body.access_token;

    const child = await request(app.getHttpServer())
      .post('/children')
      .set('Authorization', `Bearer ${t}`)
      .send({ name: '娃2' })
      .expect(201);

    const pkg = await request(app.getHttpServer())
      .post('/lesson-packages')
      .set('Authorization', `Bearer ${t}`)
      .send({ totalCredits: 2 })
      .expect(201);

    const starts = new Date(Date.now() + 172800000).toISOString();
    const ends = new Date(Date.now() + 172800000 + 3600000).toISOString();

    const session = await request(app.getHttpServer())
      .post('/sessions')
      .set('Authorization', `Bearer ${t}`)
      .send({
        title: '幂等课',
        startsAt: starts,
        endsAt: ends,
        capacity: 2,
        teacherName: '老师',
      })
      .expect(201);

    const booking = await request(app.getHttpServer())
      .post('/bookings')
      .set('Authorization', `Bearer ${t}`)
      .send({
        sessionId: session.body.id,
        childId: child.body.id,
        packageId: pkg.body.id,
      })
      .expect(201);

    const key = `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await request(app.getHttpServer())
      .post(`/bookings/${booking.body.id}/complete`)
      .set('Authorization', `Bearer ${t}`)
      .set('Idempotency-Key', key)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/bookings/${booking.body.id}/complete`)
      .set('Authorization', `Bearer ${t}`)
      .set('Idempotency-Key', key)
      .expect(201);

    const list = await request(app.getHttpServer())
      .get('/lesson-packages')
      .set('Authorization', `Bearer ${t}`)
      .expect(200);

    const found = list.body.find((p: { id: string }) => p.id === pkg.body.id);
    expect(found.remainingCredits).toBe(1);
  });

  afterEach(async () => {
    await app.close();
  });
});
