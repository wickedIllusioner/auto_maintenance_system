import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Доверие первому прокси-серверу перед Node.js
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
    origin: (origin, callback) => {
      callback(null, true);
    },
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('AutoFleet Maintenance API')
    .setDescription(
      'Система планирования и контроля ТО транспортных средств. Защищенное API с ролевой моделью',
    )
    .setVersion('1.0')
    .addCookieAuth('accessToken')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT ?? 5000);
}
bootstrap();
