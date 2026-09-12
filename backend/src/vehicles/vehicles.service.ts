import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Prisma, Role, TaskStatus } from '@prisma/client';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import {
  encryptField,
  decryptField,
  hashForUniqueness,
} from 'src/core/utils/crypto.util';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class VehiclesService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly mailService: MailService,
  ) {}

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

    // Проверка приближения планового регламентного ТО (осталось 500 км или менее)
    try {
      const upcomingTasks = await this.prismaService.maintenanceTask.findMany({
        where: {
          plan: { vehicleId: id },
          status: TaskStatus.PENDING,
          scheduledMileage: {
            not: null,
            lte: dto.mileage + 500,
          },
        },
        include: {
          plan: true,
        },
      });

      if (upcomingTasks.length > 0 && vehicle.owner?.email) {
        const tasksListHtml = upcomingTasks
          .map(
            (t) =>
              `<li style="margin-bottom: 6px;">
                <strong>${t.plan.name}</strong>: плановый пробег 
                <span style="font-family: monospace;">${t.scheduledMileage?.toLocaleString()} км</span> 
                (осталось: ~${Math.max(0, (t.scheduledMileage || 0) - dto.mileage)} км)
              </li>`,
          )
          .join('');

        const emailHtml = `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <div style="background-color: #b45309; color: #fff; padding: 20px; text-align: center;">
              <h2 style="margin: 0; font-size: 20px;">Напоминание о плановом ТО</h2>
            </div>
            <div style="padding: 24px;">
              <p style="font-size: 16px; margin-top: 0;">Здравствуйте, <strong>${vehicle.owner.fullName}</strong>!</p>
              <p>Показания одометра для вашего автомобиля <strong>${vehicle.brand} ${vehicle.model}</strong> (${vehicle.licensePlate}) были обновлены до <strong>${dto.mileage.toLocaleString()} км</strong>.</p>
              <p>По регламенту приближается срок выполнения обязательного технического обслуживания:</p>
              <ul style="background-color: #fefce8; border-left: 4px solid #eab308; padding: 12px 12px 12px 28px; margin: 20px 0; border-radius: 4px;">
                ${tasksListHtml}
              </ul>
              <p>Рекомендуется заблаговременно обратиться к механику сервисной зоны для согласования времени обслуживания.</p>
            </div>
            <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 12px; text-align: center; font-size: 12px; color: #64748b;">
              Автоматическая система мониторинга автопарка AutoFleet.
            </div>
          </div>
        `;

        this.mailService
          .sendMail(
            vehicle.owner.email,
            `Внимание: Приближение регламентного ТО (${vehicle.brand} ${vehicle.model})`,
            emailHtml,
          )
          .catch(() => {});
      }
    } catch {}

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
