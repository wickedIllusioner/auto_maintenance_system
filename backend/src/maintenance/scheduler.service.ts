import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TaskStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly prismaService: PrismaService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleOverdueTasks() {
    this.logger.log('Запуск проверки просроченных задач ТО...');

    const pendingTasks = await this.prismaService.maintenanceTask.findMany({
      where: { status: TaskStatus.PENDING },
      include: { plan: { include: { vehicle: true } } },
    });
    let overdueCount = 0;
    const now = new Date();

    // Проверка условия просрочки по времени и пробегу
    for (const task of pendingTasks) {
      let isOverdue = false;

      if (task.scheduledDate && task.scheduledDate < now) {
        isOverdue = true;
      } else if (
        task.scheduledMileage &&
        task.plan.vehicle.currentMileage >= task.scheduledMileage
      ) {
        isOverdue = true;
      }

      if (isOverdue) {
        await this.prismaService.maintenanceTask.update({
          where: { id: task.id },
          data: { status: TaskStatus.OVERDUE },
        });
        overdueCount++;
        this.logger.warn(`Задача ${task.id} переведена в OVERDUE`);
      }
    }

    const totalOverdue = await this.prismaService.maintenanceTask.count({
      where: { status: TaskStatus.OVERDUE },
    });

    this.logger.log(
      `Проверка завершена. Новых просроченных задач: ${overdueCount}. Всего просроченных: ${totalOverdue}`,
    );
  }
}
