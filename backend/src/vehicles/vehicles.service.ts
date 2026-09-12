import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Prisma, Role } from '@prisma/client';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import {
  encryptField,
  decryptField,
  hashForUniqueness,
} from 'src/core/utils/crypto.util';

@Injectable()
export class VehiclesService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(dto: CreateVehicleDto) {
    const normalizedPlate = dto.licensePlate.trim().toUpperCase();
    const normalizedVin = dto.vin.trim().toUpperCase();

    const plateHash = hashForUniqueness(normalizedPlate);
    const vinHash = hashForUniqueness(normalizedVin);

    const existingPlate = await this.prismaService.vehicle.findFirst({
      where: { licensePlateHash: plateHash },
    });
    if (existingPlate) {
      throw new ConflictException(
        'Транспортное средство с таким гос. номером уже существует',
      );
    }

    const existingVin = await this.prismaService.vehicle.findFirst({
      where: { vinHash },
    });
    if (existingVin) {
      throw new ConflictException(
        'Транспортное средство с таким VIN уже существует',
      );
    }

    const encryptedLicensePlate = encryptField(normalizedPlate);
    const encryptedVin = encryptField(normalizedVin);

    const vehicle = await this.prismaService.vehicle.create({
      data: {
        ...dto,
        licensePlate: encryptedLicensePlate,
        licensePlateHash: plateHash,
        vin: encryptedVin,
        vinHash: vinHash,
      },
    });

    return {
      ...vehicle,
      licensePlate: normalizedPlate,
      vin: normalizedVin,
      licensePlateHash: undefined,
      vinHash: undefined,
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
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prismaService.vehicle.findMany({
        where,
        skip: 0,
        take: 500,
        include: {
          owner: {
            select: {
              fullName: true,
              email: true,
              id: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prismaService.vehicle.count({ where }),
    ]);

    let decryptedData = data.map((vehicle) => {
      const decryptedPlate = decryptField(vehicle.licensePlate);
      const decryptedVin = decryptField(vehicle.vin);
      return {
        ...vehicle,
        licensePlate: decryptedPlate,
        vin: decryptedVin,
        licensePlateHash: undefined,
        vinHash: undefined,
        owner: vehicle.owner
          ? {
              ...vehicle.owner,
              fullName: decryptField(vehicle.owner.fullName),
              email: decryptField(vehicle.owner.email),
            }
          : undefined,
      };
    });

    if (search) {
      const searchLower = search.trim().toLowerCase();
      decryptedData = decryptedData.filter(
        (v) =>
          v.licensePlate.toLowerCase().includes(searchLower) ||
          v.vin.toLowerCase().includes(searchLower) ||
          v.brand.toLowerCase().includes(searchLower) ||
          v.model.toLowerCase().includes(searchLower),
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

  async findOne(id: string, user: { id: string; role: Role }) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
      include: {
        owner: {
          select: { fullName: true, email: true, id: true },
        },
      },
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

    const decryptedPlate = decryptField(vehicle.licensePlate);
    const decryptedVin = decryptField(vehicle.vin);

    return {
      ...vehicle,
      tasks,
      licensePlate: decryptedPlate,
      vin: decryptedVin,
      licensePlateHash: undefined,
      vinHash: undefined,
      owner: vehicle.owner
        ? {
            ...vehicle.owner,
            fullName: decryptField(vehicle.owner.fullName),
            email: decryptField(vehicle.owner.email),
          }
        : undefined,
    };
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    const updateData: Prisma.VehicleUpdateInput = {};

    if (dto.licensePlate !== undefined) {
      const normalizedPlate = dto.licensePlate.trim().toUpperCase();
      const plateHash = hashForUniqueness(normalizedPlate);

      const existingPlate = await this.prismaService.vehicle.findFirst({
        where: {
          licensePlateHash: plateHash,
          NOT: { id },
        },
      });
      if (existingPlate) {
        throw new ConflictException(
          'Транспортное средство с таким гос. номером уже существует',
        );
      }

      updateData.licensePlate = encryptField(normalizedPlate);
      updateData.licensePlateHash = plateHash;
    }

    if (dto.vin !== undefined) {
      const normalizedVin = dto.vin.trim().toUpperCase();
      const vinHash = hashForUniqueness(normalizedVin);

      const existingVin = await this.prismaService.vehicle.findFirst({
        where: {
          vinHash,
          NOT: { id },
        },
      });
      if (existingVin) {
        throw new ConflictException(
          'Транспортное средство с таким VIN уже существует',
        );
      }

      updateData.vin = encryptField(normalizedVin);
      updateData.vinHash = vinHash;
    }

    if (dto.brand !== undefined) updateData.brand = dto.brand;
    if (dto.model !== undefined) updateData.model = dto.model;
    if (dto.year !== undefined) updateData.year = dto.year;
    if (dto.currentMileage !== undefined)
      updateData.currentMileage = dto.currentMileage;
    if (dto.ownerId !== undefined) {
      (updateData as any).ownerId = dto.ownerId;
    }

    const updated = await this.prismaService.vehicle.update({
      where: { id },
      data: updateData,
      include: {
        owner: {
          select: { fullName: true, email: true, id: true },
        },
      },
    });

    return {
      ...updated,
      licensePlate: decryptField(updated.licensePlate),
      vin: decryptField(updated.vin),
      licensePlateHash: undefined,
      vinHash: undefined,
      owner: updated.owner
        ? {
            ...updated.owner,
            fullName: decryptField(updated.owner.fullName),
            email: decryptField(updated.owner.email),
          }
        : undefined,
    };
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

    const updated = await this.prismaService.vehicle.update({
      where: { id },
      data: { currentMileage: dto.mileage },
    });

    return {
      ...updated,
      licensePlate: decryptField(updated.licensePlate),
      vin: decryptField(updated.vin),
      licensePlateHash: undefined,
      vinHash: undefined,
    };
  }

  async remove(id: string) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    const updated = await this.prismaService.vehicle.update({
      where: { id },
      data: { isActive: false },
    });

    return {
      ...updated,
      licensePlate: decryptField(updated.licensePlate),
      vin: decryptField(updated.vin),
      licensePlateHash: undefined,
      vinHash: undefined,
    };
  }

  async restore(id: string) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    const updated = await this.prismaService.vehicle.update({
      where: { id },
      data: { isActive: true },
    });

    return {
      ...updated,
      licensePlate: decryptField(updated.licensePlate),
      vin: decryptField(updated.vin),
      licensePlateHash: undefined,
      vinHash: undefined,
    };
  }
}
