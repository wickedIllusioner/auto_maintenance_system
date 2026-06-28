import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import cookieParser from 'cookie-parser';

describe('Автопарк и Авторизация (e2e)', () => {
  let app: INestApplication;
  let authCookie: string;

  // Инициализация всего приложения перед запуском тестов
  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true }));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Сценарий: Авторизация', () => {
    it('/auth/login (POST) - успешный вход Админа', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'admin@auto-fleet.com',
          password: 'Admin12345',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('user');
          expect(res.body.user.role).toBe('ADMIN');
        });

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();

      authCookie = cookies.find((cookie: string) =>
        cookie.startsWith('accessToken='),
      );
    });

    it('/auth/login (POST) - ошибка при неверном пароле', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@auto-fleet.com', password: 'wrongpassword' })
        .expect(401); // Ожидаем Unauthorized
    });
  });

  describe('Сценарий: Транспортные средства (Vehicles)', () => {
    it('/vehicles (GET) - отказ без авторизации', () => {
      return request(app.getHttpServer()).get('/vehicles').expect(401);
    });

    it('/vehicles (GET) - успешное получение списка с кукой', async () => {
      const response = await request(app.getHttpServer())
        .get('/vehicles')
        .set('Cookie', authCookie)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.data)).toBeTruthy();
      expect(response.body.meta).toHaveProperty('total');
    });

    it('/vehicles (GET) - проверка поиска', async () => {
      const response = await request(app.getHttpServer())
        .get('/vehicles?search=Toyota')
        .set('Cookie', authCookie)
        .expect(200);

      if (response.body.data.length > 0) {
        expect(response.body.data[0].brand.toLowerCase()).toContain('toyota');
      }
    });
  });
});
