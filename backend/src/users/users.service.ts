import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { ChangeRoleDto } from './dto/change-role.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Prisma, Role } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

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
        isActive: true,
      },
    });

    const { passwordHash: _, ...result } = user;
    return result;
  }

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
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveUser(id: string) {
    return this.prismaService.user.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, email: true, fullName: true, isActive: true },
    });
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    search?: string,
    role?: Role,
  ) {
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      isActive: true,
      ...(role ? { role } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prismaService.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          createdAt: true,
          isActive: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.user.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async changeRole(id: string, dto: ChangeRoleDto) {
    return this.prismaService.user.update({
      where: { id },
      data: {
        role: dto.role,
        hashedRefreshToken: null,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.newPassword, salt);

    return this.prismaService.user.update({
      where: { id },
      data: {
        passwordHash,
        hashedRefreshToken: null,
      },
      select: { id: true, email: true },
    });
  }

  async deleteUser(id: string) {
    const user = await this.prismaService.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    await this.prismaService.user.delete({ where: { id } });
    return { message: 'Пользователь удален' };
  }
}
