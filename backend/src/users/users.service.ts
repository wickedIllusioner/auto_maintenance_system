import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { ChangeRoleDto } from './dto/change-role.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

  // Создание нового пользователя (admin-only)
  async createUser(dto: CreateUserDto) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    const user = await this.prismaService.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        role: dto.role,
      },
    });

    const { passwordHash: _, ...result } = user;
    return result;
  }

  // Список неподтвержденных пользователей
  async getPendingUsers() {
    return this.prismaService.user.findMany({
      where: { isActive: false },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
      },
    });
  }

  // Одобрение пользователя
  async approveUser(id: string) {
    return this.prismaService.user.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, email: true, fullName: true, isActive: true },
    });
  }

  // Смена роли
  async changeRole(id: string, dto: ChangeRoleDto) {
    return this.prismaService.user.update({
      where: { id },
      data: {
        role: dto.role,
        hashedRefreshToken: null, // Принудительное завершение сессии
      },
      select: { id: true, email: true, fullName: true, role: true },
    });
  }

  // Сброс пароля
  async resetPassword(id: string, dto: ResetPasswordDto) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.newPassword, salt);

    return this.prismaService.user.update({
      where: { id },
      data: {
        passwordHash,
        hashedRefreshToken: null, // Принудительное завершение сессии
      },
      select: { id: true, email: true },
    });
  }

  async findAll() {
    return this.prismaService.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
      },
    });
  }

  async deleteUser(id: string) {
    return this.prismaService.user.delete({
      where: { id },
    });
  }
}
