import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, TaskStatus, WorkOrderStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateTaskStatusDto } from './dto/update-status.dto';
import { CompleteTaskDto } from './dto/complete-status.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prismaService: PrismaService) {}

  // Получение списка задач
  async findAll(user: { id: string; role: Role }) {
    // Оператор видит задачи, которые ожидают или просрочены
    if (user.role === Role.OPERATOR) {
      return this.prismaService.maintenanceTask.findMany({
        where: {
          status: {
            in: [
              TaskStatus.PENDING,
              TaskStatus.IN_PROGRESS,
              TaskStatus.OVERDUE,
            ],
          },
        },
        include: {
          plan: {
            include: {
              vehicle: true,
            },
          },
        },
        orderBy: { scheduledDate: 'asc' },
      });
    }

    // Менеджер и Администратор видят все задачи
    return this.prismaService.maintenanceTask.findMany({
      include: {
        plan: {
          include: {
            vehicle: true,
          },
        },
        createdBy: true,
        workOrder: true,
      },
    });
  }

  // Смена статуса
  async updateStatus(id: string, dto: UpdateTaskStatusDto) {
    const task = await this.prismaService.maintenanceTask.findUnique({
      where: { id },
    });
    if (!task) throw new NotFoundException('Задача не найдена');

    if (dto.status === TaskStatus.COMPLETED) {
      throw new BadRequestException(
        'Для завершения задачи необходимо использовать endpoint /complete с оформлением заказа-наряда',
      );
    }

    return this.prismaService.maintenanceTask.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  // Завершение задачи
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
      // Создание заказа-наряда
      const workOrder = await prisma.workOrder.create({
        data: {
          number: workOrderNumber,
          status: WorkOrderStatus.COMPLETED,
          totalCost: dto.totalCost,
          notes: dto.notes,
          performedAt: new Date(),
          executorId: userId, // Оператор, который выполнил работу
          vehicleId: task.plan.vehicleId, // Привязываем к авто
        },
      });

      // Обновление статуса задачи и привязка WorkOrder
      const updatedTask = await prisma.maintenanceTask.update({
        where: { id: taskId },
        data: {
          status: TaskStatus.COMPLETED,
          completedAt: new Date(),
          workOrderId: workOrder.id,
        },
      });

      return { updatedTask, workOrder };
    });
  }
}
