import { Test, TestingModule } from '@nestjs/testing';
import { VehiclesService } from './vehicles.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { Role } from '@prisma/client';

const mockPrismaService = {
  vehicle: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

describe('VehiclesService', () => {
  let service: VehiclesService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehiclesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<VehiclesService>(VehiclesService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('updateMileage', () => {
    it('Должен выбросить ошибку BadRequestException, если новый пробег меньше текущего', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        id: '1',
        currentMileage: 50000,
        ownerId: 'driver-1',
      });

      const user = { id: 'driver-1', role: Role.DRIVER };

      await expect(
        service.updateMileage('1', { mileage: 40000 }, user),
      ).rejects.toThrow(BadRequestException);
    });

    it('Должен успешно обновить пробег, если значение корректное', async () => {
      prisma.vehicle.findUnique.mockResolvedValue({
        id: '1',
        currentMileage: 50000,
        ownerId: 'driver-1',
      });

      prisma.vehicle.update.mockResolvedValue({
        id: '1',
        currentMileage: 60000,
      });

      const user = { id: 'driver-1', role: Role.DRIVER };

      const result = await service.updateMileage('1', { mileage: 60000 }, user);
      expect(result.currentMileage).toBe(60000);

      expect(prisma.vehicle.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { currentMileage: 60000 },
      });
    });
  });
});
