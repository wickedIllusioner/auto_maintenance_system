import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Prisma, Role } from '@prisma/client';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { encryptField, decryptField } from 'src/core/utils/crypto.util';

@Injectable()
export class VehiclesService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(dto: CreateVehicleDto) {
    const encryptedLicensePlate = encryptField(dto.licensePlate);

    const vehicle = await this.prismaService.vehicle.create({
      data: {
        ...dto,
        licensePlate: encryptedLicensePlate
      },
    });

    return {
      ...vehicle,
      licensePlate: dto.licensePlate.toUpperCase(),
    };
  }

  async findAll(
    user: { id: string; role: Role },
    page: number = 1,
    limit: number = 10,
    search?: string,
  ) {
    if (!user) {
      throw new Error('User not found');
    }

    const skip = (page - 1) * limit;

    const where: Prisma.VehicleWhereInput = {
      ...(user?.role === Role.DRIVER
        ? { ownerId: user.id, isActive: true }
        : {}),
      ...(search
        ? {
            OR: [
              { brand: { contains: search, mode: 'insensitive' } },
              { model: { contains: search, mode: 'insensitive' } },
              { vin: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prismaService.vehicle.findMany({
        where,
        skip,
        take: limit,
        include: {
          owner: {
            select: {
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.vehicle.count({ where }),
    ]);

    const decryptedData = data.map((vehicle) => ({
      ...vehicle,
      licensePlate: decryptField(vehicle.licensePlate)
    }))

    return {
      data: decryptedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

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

    const tasks = await this.prismaService.maintenanceTask.findMany({
      where: { plan: { vehicleId: id }, status: 'COMPLETED' },
      include: {
        plan: {
          select: { name: true },
        },
        workOrder: true,
      },
      orderBy: { completedAt: 'desc' },
    });

    return { ...vehicle, tasks, licensePlate: decryptField(vehicle.licensePlate) };
  }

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

  async remove(id: string) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    return this.prismaService.vehicle.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async restore(id: string) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    return this.prismaService.vehicle.update({
      where: { id },
      data: { isActive: true },
    });
  }
}
