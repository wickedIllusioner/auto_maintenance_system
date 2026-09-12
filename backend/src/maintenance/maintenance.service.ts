import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlanDto } from './dto/create-plan.dto';
import { TaskStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { decryptField, maskLicensePlate } from 'src/core/utils/crypto.util';

@Injectable()
export class MaintenanceService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(dto: CreatePlanDto, userId: string) {
    const vehicle = await this.prismaService.vehicle.findUnique({
      where: { id: dto.vehicleId },
    });
    if (!vehicle)
      throw new NotFoundException('Транспортное средство не найдено');

    const plan = await this.prismaService.maintenancePlan.create({ data: dto });
    await this.generateInitialTask(plan, vehicle.currentMileage, userId);

    return plan;
  }

  async findAll(
    user: { id: string; role: Role },
    page: number = 1,
    limit: number = 10,
    search?: string,
  ) {
    if (!user) {
      return { data: [], meta: { total: 0, page, limit, totalPages: 0 } };
    }

    const skip = (page - 1) * limit;

    const where: Prisma.MaintenancePlanWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              {
                vehicle: {
                  licensePlate: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prismaService.maintenancePlan.findMany({
        where,
        skip,
        take: limit,
        include: {
          vehicle: {
            select: {
              brand: true,
              model: true,
              licensePlate: true,
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
      this.prismaService.maintenancePlan.count({ where }),
    ]);

    const formattedData = data.map((plan) => ({
      ...plan,
      vehicle: plan.vehicle
        ? {
            ...plan.vehicle,
            licensePlate: maskLicensePlate(
              decryptField(plan.vehicle.licensePlate),
            ),
          }
        : null,
    }));

    return {
      data: formattedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async generateInitialTask(
    plan: { id: string; intervalType: any; intervalValue: number },
    currentMileage: number,
    userId: string,
  ) {
    let scheduledDate: Date | null = null;
    let scheduledMileage: number | null = null;

    if (plan.intervalType === 'TIME') {
      scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + plan.intervalValue);
    } else if (plan.intervalType === 'MILEAGE') {
      scheduledMileage = currentMileage + plan.intervalValue;
    }

    await this.prismaService.maintenanceTask.create({
      data: {
        planId: plan.id,
        scheduledDate,
        scheduledMileage,
        status: TaskStatus.PENDING,
        createdById: userId,
      },
    });
  }
}
