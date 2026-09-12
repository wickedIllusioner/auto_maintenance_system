import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { DateRangeDto } from './dto/date-range.dto';
import { TaskStatus } from '@prisma/client';
import { decryptField, maskLicensePlate } from 'src/core/utils/crypto.util';

@Injectable()
export class ReportsService {
  constructor(private readonly prismaService: PrismaService) {}

  async getCompletedTasksCount(dto: DateRangeDto) {
    const start = new Date(dto.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dto.endDate);
    end.setHours(23, 59, 59, 999);

    const count = await this.prismaService.maintenanceTask.count({
      where: {
        status: TaskStatus.COMPLETED,
        completedAt: {
          gte: start,
          lte: end,
        },
      },
    });

    return {
      startDate: dto.startDate,
      endDate: dto.endDate,
      completedTasks: count,
    };
  }

  async getProblematicVehicles(dto: DateRangeDto) {
    const start = new Date(dto.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dto.endDate);
    end.setHours(23, 59, 59, 999);

    // Все просроченные задачи (в том числе те, что по пробегу)
    const overdueTasks = await this.prismaService.maintenanceTask.findMany({
      where: {
        status: TaskStatus.OVERDUE,
        OR: [
          { scheduledDate: { gte: start, lte: end } },
          { scheduledDate: null },
        ],
      },
      include: {
        plan: {
          include: { vehicle: true },
        },
      },
    });

    // Группируем просрочки по автомобилям
    const vehicleMap = new Map();
    for (const task of overdueTasks) {
      const v = task.plan.vehicle;
      if (!vehicleMap.has(v.id)) {
        vehicleMap.set(v.id, {
          vehicleId: v.id,
          licensePlate: maskLicensePlate(decryptField(v.licensePlate)),
          overdueCount: 0,
        });
      }
      vehicleMap.get(v.id).overdueCount += 1;
    }

    // Массив, отсортированный по убыванию количества просрочек
    return Array.from(vehicleMap.values()).sort(
      (a, b) => b.overdueCount - a.overdueCount,
    );
  }
}
