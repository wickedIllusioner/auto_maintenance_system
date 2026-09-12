import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from './dto/register.dto';
import { Role } from '@prisma/client';
import {
  encryptFieldPreserveCase,
  decryptField,
  hashForUniqueness,
} from 'src/core/utils/crypto.util';

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async getTokens(userId: string, email: string, role: string) {
    const jwtPayload = { sub: userId, email, role };
    const secret = this.configService.get<string>('JWT_SECRET');

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(jwtPayload, { secret, expiresIn: '15m' }),
      this.jwtService.signAsync(jwtPayload, { secret, expiresIn: '7d' }),
    ]);

    return { accessToken, refreshToken };
  }

  async updateRefreshTokenHash(userId: string, refreshToken: string) {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(refreshToken, salt);

    await this.prismaService.user.update({
      where: { id: userId },
      data: { hashedRefreshToken: hash },
    });
  }

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const emailHash = hashForUniqueness(normalizedEmail);

    const existingUser = await this.prismaService.user.findFirst({
      where: { emailHash },
    });

    if (existingUser) {
      throw new ConflictException('Email уже занят другим пользователем');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    const encryptedEmail = encryptFieldPreserveCase(normalizedEmail);
    const encryptedFullName = encryptFieldPreserveCase(dto.fullName);

    await this.prismaService.user.create({
      data: {
        email: encryptedEmail,
        emailHash,
        passwordHash,
        fullName: encryptedFullName,
        role: Role.DRIVER,
        isActive: false,
      },
    });

    return {
      message: 'Регистрация успешна. Ожидайте подтверждения администратора',
    };
  }

  async login(loginDto: LoginDto) {
    const normalizedEmail = loginDto.email.trim().toLowerCase();
    const emailHash = hashForUniqueness(normalizedEmail);

    const user = await this.prismaService.user.findFirst({
      where: { emailHash },
    });

    if (
      !user ||
      !(await bcrypt.compare(loginDto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Ваш аккаунт ожидает подтверждения или был заблокирован',
      );
    }

    const decryptedEmail = decryptField(user.email);
    const decryptedFullName = decryptField(user.fullName);

    const tokens = await this.getTokens(user.id, decryptedEmail, user.role);
    await this.updateRefreshTokenHash(user.id, tokens.refreshToken);

    return {
      tokens,
      user: {
        id: user.id,
        email: decryptedEmail,
        fullName: decryptedFullName,
        role: user.role,
      },
    };
  }

  async logout(userId: string) {
    await this.prismaService.user.updateMany({
      where: { id: userId },
      data: { hashedRefreshToken: null },
    });
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.hashedRefreshToken || !user.isActive) {
      throw new ForbiddenException('Доступ запрещен или аккаунт деактивирован');
    }

    const refreshTokenMatches = await bcrypt.compare(
      refreshToken,
      user.hashedRefreshToken,
    );
    if (!refreshTokenMatches) {
      throw new ForbiddenException('Доступ запрещен');
    }

    const decryptedEmail = decryptField(user.email);
    const tokens = await this.getTokens(userId, decryptedEmail, user.role);
    await this.updateRefreshTokenHash(user.id, tokens.refreshToken);

    return tokens;
  }
}
