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
import {
  encryptFieldPreserveCase,
  decryptField,
  hashForUniqueness,
} from 'src/core/utils/crypto.util';

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

  async createUser(dto: CreateUserDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const emailHash = hashForUniqueness(normalizedEmail);

    const existingUser = await this.prismaService.user.findFirst({
      where: { emailHash },
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    const encryptedEmail = encryptFieldPreserveCase(normalizedEmail);
    const encryptedFullName = encryptFieldPreserveCase(dto.fullName);

    const user = await this.prismaService.user.create({
      data: {
        email: encryptedEmail,
        emailHash,
        passwordHash,
        fullName: encryptedFullName,
        role: dto.role,
        isActive: true,
      },
    });

    const { passwordHash: _, ...result } = user;
    return {
      ...result,
      email: normalizedEmail,
      fullName: dto.fullName,
      emailHash: undefined,
    };
  }

  async getPendingUsers() {
    const users = await this.prismaService.user.findMany({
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

    return users.map((u) => ({
      ...u,
      email: decryptField(u.email),
      fullName: decryptField(u.fullName),
    }));
  }

  async approveUser(id: string) {
    const user = await this.prismaService.user.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, email: true, fullName: true, isActive: true },
    });

    return {
      ...user,
      email: decryptField(user.email),
      fullName: decryptField(user.fullName),
    };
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
    };

    const [data, total] = await Promise.all([
      this.prismaService.user.findMany({
        where,
        skip: 0,
        take: 500,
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

    let decryptedData = data.map((u) => ({
      ...u,
      email: decryptField(u.email),
      fullName: decryptField(u.fullName),
    }));

    if (search) {
      const searchLower = search.trim().toLowerCase();
      decryptedData = decryptedData.filter(
        (u) =>
          u.fullName.toLowerCase().includes(searchLower) ||
          u.email.toLowerCase().includes(searchLower),
      );
    }

    const filteredTotal = decryptedData.length;
    const paginatedData = decryptedData.slice(skip, skip + limit);

    return {
      data: paginatedData,
      meta: {
        total: search ? filteredTotal : total,
        page,
        limit,
        totalPages: Math.ceil((search ? filteredTotal : total) / limit),
      },
    };
  }

  async changeRole(id: string, dto: ChangeRoleDto) {
    const user = await this.prismaService.user.update({
      where: { id },
      data: {
        role: dto.role,
        hashedRefreshToken: null,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    return {
      ...user,
      email: decryptField(user.email),
      fullName: decryptField(user.fullName),
    };
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.newPassword, salt);

    const user = await this.prismaService.user.update({
      where: { id },
      data: {
        passwordHash,
        hashedRefreshToken: null,
      },
      select: { id: true, email: true },
    });

    return {
      ...user,
      email: decryptField(user.email),
    };
  }

  async deleteUser(id: string) {
    const user = await this.prismaService.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    await this.prismaService.user.delete({ where: { id } });
    return { message: 'Пользователь удален' };
  }
}
