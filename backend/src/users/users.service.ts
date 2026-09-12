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
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly mailService: MailService,
  ) {}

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

    const decryptedEmail = decryptField(user.email);
    const decryptedFullName = decryptField(user.fullName);

    if (decryptedEmail) {
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #0f172a; color: #fff; padding: 20px; text-align: center;">
            <h2 style="margin: 0; font-size: 20px;">Корпоративный автопарк AutoFleet</h2>
          </div>
          <div style="padding: 24px;">
            <p style="font-size: 16px; margin-top: 0;">Здравствуйте, <strong>${decryptedFullName}</strong>!</p>
            <p>Ваша учетная запись в системе управления автопарком была успешно <strong>одобрена администратором</strong>.</p>
            <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 12px; margin: 20px 0; border-radius: 4px;">
              <span style="color: #166534; font-weight: bold;">Статус аккаунта: Активен</span>
            </div>
            <p>Теперь вам доступен вход в личный кабинет с использованием вашего адреса электронной почты и установленного при регистрации пароля.</p>
          </div>
          <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 12px; text-align: center; font-size: 12px; color: #64748b;">
            Это автоматическое уведомление, отвечать на него не требуется.
          </div>
        </div>
      `;

      this.mailService
        .sendMail(
          decryptedEmail,
          'Ваша учетная запись активирована | AutoFleet',
          emailHtml,
        )
        .catch(() => {});
    }

    return {
      ...user,
      email: decryptedEmail,
      fullName: decryptedFullName,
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
