import { Test, TestingModule } from '@nestjs/testing';
import { MaintenanceService } from './maintenance.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { Role, TaskStatus } from '@prisma/client';

const mockPrismaService = {
  vehicle: {
    findUnique: jest.fn(),
  },
  maintenancePlan: {
    create: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  },
  maintenanceTask: {
    create: jest.fn(),
  },
};

describe('MaintenanceService', () => {
  let service: MaintenanceService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaintenanceService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<MaintenanceService>(MaintenanceService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('Должен выбросить NotFoundException, если ТС не найдено', async () => {
      prisma.vehicle.findUnique.mockResolvedValue(null);

      const dto: any = { vehicleId: 'invalid-id' };

      await expect(service.create(dto, 'admin-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('Должен создать регламент и сгенерировать задачу ПО ПРОБЕГУ (MILEAGE)', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        id: 'car-1',
        currentMileage: 50000,
      });

      prisma.maintenancePlan.create.mockResolvedValue({
        id: 'plan-1',
        intervalType: 'MILEAGE',
        intervalValue: 15000,
      });

      const dto: any = {
        vehicleId: 'car-1',
        intervalType: 'MILEAGE',
        intervalValue: 15000,
      };

      const result = await service.create(dto, 'admin-1');

      expect(result.id).toBe('plan-1');
      // Главная проверка бизнес-логики: 50000 (текущий) + 15000 (интервал) = 65000
      expect(prisma.maintenanceTask.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          planId: 'plan-1',
          status: TaskStatus.PENDING,
          scheduledMileage: 65000,
          scheduledDate: null,
          createdById: 'admin-1',
        }),
      });
    });

    it('должен создать регламент и сгенерировать задачу ПО ВРЕМЕНИ (TIME)', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        id: 'car-1',
        currentMileage: 50000,
      });

      prisma.maintenancePlan.create.mockResolvedValue({
        id: 'plan-2',
        intervalType: 'TIME',
        intervalValue: 30,
      });

      const dto: any = {
        vehicleId: 'car-1',
        intervalType: 'TIME',
        intervalValue: 30,
      };

      await service.create(dto, 'admin-1');

      expect(prisma.maintenanceTask.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          planId: 'plan-2',
          status: TaskStatus.PENDING,
          scheduledMileage: null,
          scheduledDate: expect.any(Date),
          createdById: 'admin-1',
        }),
      });
    });
  });

  describe('findAll', () => {
    it('Должен вернуть пустой массив, если пользователь не передан', async () => {
      const result = await service.findAll(null as any);
      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('Должен вернуть пагинированный список регламентов', async () => {
      const mockPlans = [{ id: '1', name: 'ТО-1' }];
      prisma.maintenancePlan.findMany.mockResolvedValue(mockPlans);
      prisma.maintenancePlan.count.mockResolvedValue(1);

      const user = { id: 'admin-1', role: Role.ADMIN };
      const result = await service.findAll(user, 1, 10);

      expect(result.data).toEqual(mockPlans);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });
  });
});
