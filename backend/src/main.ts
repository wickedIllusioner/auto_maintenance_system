import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Доверяем первому прокси-серверу перед Node.js
  app.set('trust proxy', 1);

  // Парсер кук
  app.use(cookieParser());

  // Глобальная валидация
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // удаление полей, которые отсутствуют в DTO
      transform: true, // автоматическое преобразование типов
      forbidNonWhitelisted: true, // ошибка с лишними полями
    }),
  );

  // Настройка CORS
  app.enableCors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 5000);
}
bootstrap();
