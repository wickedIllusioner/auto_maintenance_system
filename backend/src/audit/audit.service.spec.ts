import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from './audit.service';
import { PrismaService } from 'src/prisma/prisma.service';

const mockPrismaService = {
  taskLog: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
};

describe('AuditService', () => {
  let service: AuditService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getAuditLog', () => {
    it('Должен возвращать данные с правильной метаинформацией пагинации', async () => {
      const mockLogs = [{ id: 'log1', action: 'CREATE' }];
      prisma.taskLog.findMany.mockResolvedValue(mockLogs);
      prisma.taskLog.count.mockResolvedValue(25);

      const result = await service.getAuditLog(2, 10);

      expect(result.data).toEqual(mockLogs);
      expect(result.meta).toEqual({
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      });
      expect(prisma.taskLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
    });
  });
});
