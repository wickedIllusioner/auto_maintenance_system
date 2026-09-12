import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST', 'smtp.gmail.com'),
      port: Number(this.configService.get<number>('SMTP_PORT', 465)),
      secure: this.configService.get<string>('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async onModuleInit() {
    try {
      await this.transporter.verify();
      this.logger.log(
        'SMTP-шлюз Google успешно подключен и готов к отправке писем',
      );
    } catch (error) {
      this.logger.error('Сбой проверки подключения к SMTP Google:', error);
    }
  }

  async sendMail(to: string, subject: string, html: string) {
    try {
      const from =
        this.configService.get<string>('SMTP_FROM') ||
        this.configService.get<string>('SMTP_USER');

      const info = await this.transporter.sendMail({
        from,
        to,
        subject,
        html,
        text: html.replace(/<[^>]*>?/gm, ''),
      });

      this.logger.log(
        `Письмо успешно отправлено на ${to} [MessageId: ${info.messageId}]`,
      );
      return info;
    } catch (error) {
      // Логируем ошибку, но не прерываем выполнение основного запроса в БД
      this.logger.error(`Ошибка при отправке письма на ${to}:`, error);
    }
  }
}
