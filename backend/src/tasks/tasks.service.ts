import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  Role,
  TaskStatus,
  WorkOrderStatus,
  ActionType,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateTaskStatusDto } from './dto/update-status.dto';
import { CompleteTaskDto } from './dto/complete-status.dto';
import { decryptField, maskLicensePlate } from 'src/core/utils/crypto.util';

@Injectable()
export class TasksService {
  constructor(private readonly prismaService: PrismaService) {}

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

    const searchWhere: Prisma.MaintenanceTaskWhereInput = search
      ? {
          plan: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              {
                vehicle: {
                  licensePlate: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          },
        }
      : {};

    const roleWhere: Prisma.MaintenanceTaskWhereInput =
      user.role === Role.OPERATOR
        ? {
            status: {
              in: [
                TaskStatus.PENDING,
                TaskStatus.IN_PROGRESS,
                TaskStatus.OVERDUE,
              ],
            },
          }
        : {};

    const where: Prisma.MaintenanceTaskWhereInput = {
      ...searchWhere,
      ...roleWhere,
    };

    const [data, total] = await Promise.all([
      this.prismaService.maintenanceTask.findMany({
        where,
        skip,
        take: limit,
        include: {
          plan: {
            include: {
              vehicle: true,
            },
          },
          workOrder: true,
        },
        orderBy: { scheduledDate: 'asc' },
      }),
      this.prismaService.maintenanceTask.count({ where }),
    ]);

    const formattedData = data.map((task) => ({
      ...task,
      plan: task.plan
        ? {
            ...task.plan,
            vehicle: task.plan.vehicle
              ? {
                  ...task.plan.vehicle,
                  licensePlate: maskLicensePlate(
                    decryptField(task.plan.vehicle.licensePlate),
                  ),
                }
              : null,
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

  async updateStatus(id: string, dto: UpdateTaskStatusDto, userId?: string) {
    const task = await this.prismaService.maintenanceTask.findUnique({
      where: { id },
    });
    if (!task) throw new NotFoundException('Задача не найдена');

    const updatedTask = await this.prismaService.maintenanceTask.update({
      where: { id },
      data: { status: dto.status },
    });

    await this.prismaService.taskLog.create({
      data: {
        taskId: id,
        oldStatus: task.status,
        newStatus: dto.status,
        actionType: ActionType.UPDATE,
        changedById: userId,
      },
    });

    return updatedTask;
  }

  async completeTask(taskId: string, dto: CompleteTaskDto, userId: string) {
    const task = await this.prismaService.maintenanceTask.findUnique({
      where: { id: taskId },
      include: { plan: true },
    });

    if (!task) throw new NotFoundException('Задача не найдена');
    if (task.status === TaskStatus.COMPLETED) {
      throw new BadRequestException('Задача уже завершена');
    }

    const workOrderNumber = `WO-${Date.now().toString().slice(-8)}`;

    return this.prismaService.$transaction(async (prisma) => {
      const workOrder = await prisma.workOrder.create({
        data: {
          number: workOrderNumber,
          status: WorkOrderStatus.COMPLETED,
          totalCost: dto.totalCost,
          notes: dto.notes,
          performedAt: new Date(),
          executorId: userId,
          vehicleId: task.plan.vehicleId,
        },
      });

      const updatedTask = await prisma.maintenanceTask.update({
        where: { id: taskId },
        data: {
          status: TaskStatus.COMPLETED,
          completedAt: new Date(),
          workOrderId: workOrder.id,
        },
      });

      await prisma.taskLog.create({
        data: {
          taskId: taskId,
          oldStatus: task.status,
          newStatus: TaskStatus.COMPLETED,
          actionType: ActionType.UPDATE,
          changedById: userId,
        },
      });

      return { task: updatedTask, workOrder };
    });
  }
}
