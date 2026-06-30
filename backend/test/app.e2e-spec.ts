import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import cookieParser from 'cookie-parser';

describe('Автопарк и Авторизация (e2e)', () => {
  let app: INestApplication;
  let agent: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true }));

    await app.init();
    
    // Инициализация агента
    agent = request.agent(app.getHttpServer()); 
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Сценарий: Авторизация', () => {
    it('/auth/login (POST) - успешный вход Админа', async () => {
      const response = await agent 
        .post('/auth/login')
        .send({
          email: 'admin@auto-fleet.com',
          password: 'Password123!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.role).toBe('ADMIN');
    });
  });

  describe('Сценарий: Транспортные средства (Vehicles)', () => {
    it('/vehicles (GET) - успешное получение списка с кукой', async () => {
      // Запрос через agent автоматически отправит сохраненную куку accessToken
      const response = await agent
        .get('/vehicles')
        .expect(200); 

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBeTruthy();
    });
  });
});