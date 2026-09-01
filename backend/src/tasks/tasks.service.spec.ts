import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TaskStatus } from '@prisma/client';

const mockPrismaService = {
  maintenanceTask: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  workOrder: {
    create: jest.fn(),
  },
  taskLog: {
    create: jest.fn(),
  },
  // Мок транзакции: вызов переданной функции с mockPrismaService
  $transaction: jest
    .fn()
    .mockImplementation(async (cb) => cb(mockPrismaService)),
};

describe('TasksService', () => {
  let service: TasksService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('completeTask', () => {
    it('Должен выбросить NotFoundException, если задача не найдена', async () => {
      prisma.maintenanceTask.findUnique.mockResolvedValue(null);

      await expect(
        service.completeTask('invalid-id', { totalCost: 1000 }, 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('Должен выбросить BadRequestException, если задача уже завершена', async () => {
      prisma.maintenanceTask.findUnique.mockResolvedValue({
        id: 'task-1',
        status: TaskStatus.COMPLETED,
      });

      await expect(
        service.completeTask('task-1', { totalCost: 1000 }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('Должен успешно завершить задачу и создать заказ-наряд', async () => {
      prisma.maintenanceTask.findUnique.mockResolvedValue({
        id: 'task-1',
        status: TaskStatus.IN_PROGRESS,
        plan: { vehicleId: 'car-1' },
      });

      prisma.workOrder.create.mockResolvedValue({
        id: 'wo-1',
        totalCost: 5000,
      });
      prisma.maintenanceTask.update.mockResolvedValue({
        id: 'task-1',
        status: TaskStatus.COMPLETED,
      });

      const result = await service.completeTask(
        'task-1',
        { totalCost: 5000, notes: 'Всё ок' },
        'operator-1',
      );

      expect(prisma.workOrder.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          totalCost: 5000,
          notes: 'Всё ок',
          executorId: 'operator-1',
          vehicleId: 'car-1',
        }),
      });

      expect(prisma.maintenanceTask.update).toHaveBeenCalledWith({
        where: { id: 'task-1' },
        data: { status: TaskStatus.COMPLETED, completedAt: expect.any(Date) },
      });

      expect(result.task.status).toBe(TaskStatus.COMPLETED);
    });
  });
});
