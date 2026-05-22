import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlanDto } from './dto/create-plan.dto';
import { TaskStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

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

  // Вспомогательный метод создания первой задачи
  private async generateInitialTask(
    plan: { id: string; intervalType: any; intervalValue: number },
    currentMileage: number,
    userId: string,
  ) {
    let scheduledDate: Date | null = null;
    let scheduledMileage: number | null = null;

    if (plan.intervalType === 'TIME') {
      scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + plan.intervalValue); // Прибавляем дни
    } else if (plan.intervalType === 'MILEAGE') {
      scheduledMileage = currentMileage + plan.intervalValue; // Прибавляем километры к текущему пробегу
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

  async findAll() {
    return this.prismaService.maintenancePlan.findMany({
      include: { vehicle: { select: { licensePlate: true, brand: true } } },
    });
  }
}
