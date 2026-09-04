import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import type { Response } from 'express';
import { JwtRefreshGuard } from 'src/core/guards/jwt-refresh.guard';
import { Throttle } from '@nestjs/throttler';
import { RegisterDto } from './dto/register.dto';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Аутентификация (Auth)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Конфигурация куки
  private setCookies(res: Response, accessToken: string, refreshToken: string) {
    const isProduction = process.env.NODE_ENV === 'production';

    const cookieOptions = {
      httpOnly: true, // запрет к кукам из JS
      sameSite: 'lax' as const, // защита от CSRF
      secure: isProduction,
    };

    res.cookie('accessToken', accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  @Post('register')
  @ApiOperation({
    summary: 'Открытая регистрация',
    description: 'Регистрация нового водителя (требует подтверждения).',
  })
  @ApiResponse({ status: 201, description: 'Регистрация успешна.' })
  @ApiResponse({ status: 409, description: 'Email уже занят.' })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @ApiOperation({
    summary: 'Вход в систему',
    description:
      'Устанавливает HttpOnly куки с токенами. Защищено от Brute-force.',
  })
  @ApiResponse({ status: 200, description: 'Успешный вход.' })
  @ApiResponse({ status: 401, description: 'Неверный email или пароль.' })
  @ApiResponse({ status: 403, description: 'Аккаунт не подтвержден.' })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { tokens, user } = await this.authService.login(loginDto);
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);
    return user; // токены в заголовках, возврат пользователя
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @ApiCookieAuth('accessToken')
  @ApiOperation({
    summary: 'Выход из системы',
    description: 'Удаляет куки и завершает сессию.',
  })
  @ApiResponse({ status: 201, description: 'Успешный выход.' })
  async logout(
    @CurrentUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.id);

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    return { message: 'Успешный выход' };
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @ApiCookieAuth('refreshToken')
  @ApiOperation({
    summary: 'Обновление токенов',
    description: 'Использует refreshToken из кук для получения новой пары.',
  })
  @ApiResponse({ status: 201, description: 'Токены обновлены.' })
  async refreshTokens(
    @CurrentUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.refreshTokens(
      user.id,
      user.refreshToken,
    );
    this.setCookies(res, tokens.accessToken, tokens.refreshToken);

    return { message: 'Токены обновлены' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiCookieAuth('accessToken')
  @ApiOperation({
    summary: 'Профиль пользователя',
    description: 'Получение данных текущего авторизованного пользователя.',
  })
  getProfile(@CurrentUser() user: any) {
    return user;
  }
}
