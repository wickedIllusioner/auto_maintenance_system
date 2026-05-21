import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // Генерация access + refresh токенов
  async getTokens(userId: string, email: string, role: string) {
    const jwtPayload = { sub: userId, email, role };
    const secret = this.configService.get<string>('JWT_SECRET');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(jwtPayload, { secret, expiresIn: '15m' }), // Access (15 минут)
      this.jwtService.signAsync(jwtPayload, { secret, expiresIn: '7d' }), // Refresh (7 дней)
    ]);

    return { accessToken, refreshToken };
  }

  // Хеширование, сохранение refresh token в БД
  async updateRefreshTokenHash(userId: string, refreshToken: string) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(refreshToken, salt);

    await this.prismaService.user.update({
      where: { id: userId },
      data: { hashedRefreshToken: hash },
    });
  }

  // Основной логин
  async login(loginDto: LoginDto) {
    // Поиск пользователя по email
    const user = await this.prismaService.user.findUnique({
      where: { email: loginDto.email },
    });

    // Общая ошибка - при отсутствии пользователя или некорректном пароле
    if (
      !user ||
      !(await bcrypt.compare(loginDto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const tokens = await this.getTokens(user.id, user.email, user.role);
    await this.updateRefreshTokenHash(user.id, tokens.refreshToken);

    return {
      tokens,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    };
  }

  // Выход из профиля
  async logout(userId: string) {
    await this.prismaService.user.updateMany({
      where: { id: userId },
      data: { hashedRefreshToken: null },
    });
  }

  // Обновление токенов
  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.hashedRefreshToken) {
      throw new ForbiddenException('Доступ запрещен');
    }

    const refreshTokenMatches = await bcrypt.compare(
      refreshToken,
      user.hashedRefreshToken,
    );
    if (!refreshTokenMatches) {
      throw new ForbiddenException('Доступ запрещен');
    }

    const tokens = await this.getTokens(userId, user.email, user.role);
    await this.updateRefreshTokenHash(user.id, tokens.refreshToken);

    return tokens;
  }
}
