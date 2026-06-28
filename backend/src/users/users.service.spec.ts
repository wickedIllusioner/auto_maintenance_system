import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { ConflictException } from '@nestjs/common';
import { Role } from '@prisma/client';

const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  },
};

describe('UsersService', () => {
  let service: UsersService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('createUser', () => {
    it('Должен выбросить ConflictException, если email уже занят', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@mail.com',
      });

      await expect(
        service.createUser({
          email: 'test@mail.com',
          password: '123',
          fullName: 'Test',
          role: Role.DRIVER,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('Должен успешно создать пользователя', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: '1',
        email: 'new@mail.com',
        fullName: 'New User',
        role: Role.DRIVER,
        passwordHash: 'hashed_pass',
      });

      const result = await service.createUser({
        email: 'new@mail.com',
        password: '123',
        fullName: 'New User',
        role: Role.DRIVER,
      });

      expect(result).not.toHaveProperty('passwordHash');
      expect(result.email).toBe('new@mail.com');
    });
  });
});
