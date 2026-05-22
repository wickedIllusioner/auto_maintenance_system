import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Role } from '@prisma/client';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(private readonly prismaService: PrismaService) {}

  // Создание ТС
  async create(dto: CreateVehicleDto) {
    return this.prismaService.vehicle.create({
      data: dto,
    });
  }

  // Получение списка ТС с учетом роли
  async findAll(user: { id: string; role: Role }) {
    if (user.role === Role.DRIVER) {
      return this.prismaService.vehicle.findMany({
        where: { ownerId: user.id, isActive: true },
      });
    }

    return this.prismaService.vehicle.findMany({
      include: {
        owner: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    });
  }

  // Получение одного ТС
  async findOne(id: string, user: { id: string; role: Role }) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
      include: { owner: { select: { fullName: true } } },
    });

    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    if (user.role === Role.DRIVER && vehicle.ownerId !== user.id) {
      throw new ForbiddenException(
        'Доступ к этому транспортному средству запрещен',
      );
    }

    return vehicle;
  }

  // Редактирование данных о ТС
  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });

    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    return this.prismaService.vehicle.update({
      where: { id },
      data: dto,
    });
  }

  // Обновление пробега
  async updateMileage(
    id: string,
    dto: UpdateMileageDto,
    user: { id: string; role: Role },
  ) {
    const vehicle = await this.findOne(id, user);

    if (dto.mileage < vehicle.currentMileage) {
      throw new BadRequestException(
        'Новый пробег не может быть меньше текущего',
      );
    }

    return this.prismaService.vehicle.update({
      where: { id },
      data: { currentMileage: dto.mileage },
    });
  }

  // Списание ТС
  async deactivate(id: string) {
    return this.prismaService.vehicle.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
