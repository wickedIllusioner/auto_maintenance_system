import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role, ActionType } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { randomBytes, createHash, createHmac, createCipheriv } from 'crypto';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

const ENCRYPTION_KEY = createHash('sha256')
  .update(process.env.DATA_ENCRYPTION_KEY || 'fleet-secret-key-152-fz-2026')
  .digest();
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function encryptField(plainText: string | null | undefined): string {
  if (!plainText) return '';
  const normalized = plainText.trim().toUpperCase();
  if (!normalized) return '';
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(normalized, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

function encryptFieldPreserveCase(plainText: string | null | undefined): string {
  if (!plainText) return '';
  const normalized = plainText.trim();
  if (!normalized) return '';
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(normalized, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

function hashForUniqueness(value: string | null | undefined): string {
  if (!value) return '';
  const normalized = value.trim().toUpperCase();
  return createHmac('sha256', ENCRYPTION_KEY)
    .update(normalized)
    .digest('hex');
}

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];
const generateVin = () => {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 17; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
};
const generatePlate = () => {
  const letters = 'АВЕКМНОРСТУХ';
  return `${randomItem(letters.split(''))}${randomInt(100, 999)}${randomItem(letters.split(''))}${randomItem(letters.split(''))}${randomInt(10, 199)}`;
};

async function main() {
  console.log('Очистка базы данных...');

  await prisma.maintenanceTask.updateMany({
    data: { status: 'CANCELLED' }
  });
  await prisma.workOrder.updateMany({
    data: { status: 'CANCELLED' }
  });

  await prisma.taskLog.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.maintenanceTask.deleteMany();
  await prisma.maintenancePlan.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

  console.log('Генерация базовых пользователей...');
  const createUserData = (email: string, fullName: string, role: Role, isActive: boolean = true) => {
    const normalizedEmail = email.trim().toLowerCase();
    return {
      email: encryptFieldPreserveCase(normalizedEmail),
      emailHash: hashForUniqueness(normalizedEmail),
      fullName: encryptFieldPreserveCase(fullName),
      passwordHash: defaultPasswordHash,
      role,
      isActive,
    };
  };

  const admin = await prisma.user.create({
    data: createUserData('admin@auto-fleet.com', 'Главный Администратор', Role.ADMIN),
  });

  const manager = await prisma.user.create({
    data: createUserData('manager@auto-fleet.com', 'Менеджер Системы', Role.MANAGER),
  });

  const operators = await Promise.all(
    Array.from({ length: 5 }).map((_, i) =>
      prisma.user.create({
        data: createUserData(`operator${i + 1}@auto-fleet.com`, `Механик ${i + 1}`, Role.OPERATOR),
      }),
    ),
  );

  console.log('Генерация водителей (20 записей)...');
  const drivers = await Promise.all(
    Array.from({ length: 20 }).map((_, i) =>
      prisma.user.create({
        data: createUserData(`driver${i + 1}@auto-fleet.com`, `Водитель ${i + 1}`, Role.DRIVER),
      }),
    ),
  );

  console.log('Генерация транспортных средств (25 записей)...');
  const brandsAndModels = [
    { brand: 'Toyota', model: 'Camry' },
    { brand: 'Ford', model: 'Transit' },
    { brand: 'Lada', model: 'Largus' },
    { brand: 'Mercedes-Benz', model: 'Sprinter' },
    { brand: 'Hyundai', model: 'Solaris' },
    { brand: 'Kia', model: 'Rio' },
    { brand: 'Kamaz', model: '65115' },
    { brand: 'Volkswagen', model: 'Polo' },
  ];

  const createVehicleData = (
      brand: string,
      model: string,
      licensePlate: string,
      vin: string,
      year: number,
      currentMileage: number,
      isActive: boolean,
      ownerId: string,
    ) => {
      const normalizedPlate = licensePlate.trim().toUpperCase();
      const normalizedVin = vin.trim().toUpperCase();
      return {
        brand,
        model,
        licensePlate: encryptField(normalizedPlate),
        licensePlateHash: hashForUniqueness(normalizedPlate),
        vin: encryptField(normalizedVin),
        vinHash: hashForUniqueness(normalizedVin),
        year,
        currentMileage,
        isActive,
        ownerId,
      };
    };

  const vehicles = await Promise.all(
    Array.from({ length: 25 }).map(() => {
      const car = randomItem(brandsAndModels);
      return prisma.vehicle.create({
        data: createVehicleData(
          car.brand,
          car.model,
          generatePlate(),
          generateVin(),
          randomInt(2015, 2024),
          randomInt(10000, 150000),
          randomInt(1, 10) > 1,
          randomItem(drivers).id,
        ),
      });
    }),
  );

  console.log('Генерация регламентов ТО (30 записей)...');
  const planNames = [
    'Замена масла ДВС',
    'ТО-1',
    'ТО-2',
    'Замена тормозных колодок',
    'Диагностика ходовой',
    'Замена свечей зажигания',
    'Замена антифриза',
  ];

  const plans = await Promise.all(
    Array.from({ length: 30 }).map(() =>
      prisma.maintenancePlan.create({
        data: {
          name: randomItem(planNames),
          description: 'Регулярное техническое обслуживание',
          intervalType: randomItem(['MILEAGE', 'TIME']) as any,
          intervalValue: randomItem([10000, 15000, 30, 90, 180, 365]),
          priority: randomItem(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']) as any,
          estimatedCost: randomInt(3000, 25000),
          isRecurring: true,
          vehicleId: randomItem(vehicles).id,
        },
      }),
    ),
  );

  console.log('Генерация задач ТО и истории аудита (40 записей)...');
  for (let i = 0; i < 40; i++) {
    const plan = randomItem(plans);
    const status = randomItem([
      'PENDING',
      'IN_PROGRESS',
      'COMPLETED',
      'OVERDUE',
      'CANCELLED',
    ]);
    const isCompleted = status === 'COMPLETED';
    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + randomInt(-30, 30));
    const operator = randomItem(operators);
    const planWithVehicle = await prisma.maintenancePlan.findUnique({
      where: { id: plan.id },
      include: { vehicle: true },
    });

    const task = await prisma.maintenanceTask.create({
      data: {
        status: status as any,
        scheduledDate: plan.intervalType === 'TIME' ? scheduledDate : null,
        scheduledMileage:
          plan.intervalType === 'MILEAGE' ? randomInt(10000, 160000) : null,
        completedAt: isCompleted
          ? new Date(Date.now() - randomInt(0, 30) * 86400000)
          : null,
        planId: plan.id,
        createdById: manager.id,
      },
    });

    await prisma.taskLog.create({
      data: {
        actionType: ActionType.INSERT,
        newStatus: 'PENDING',
        changedAt: new Date(Date.now() - 86400000),
        changedById: manager.id,
        taskId: task.id,
      },
    });

    if (status !== 'PENDING') {
      await prisma.taskLog.create({
        data: {
          actionType: ActionType.UPDATE,
          oldStatus: 'PENDING',
          newStatus: status as any,
          changedAt: new Date(),
          changedById: operator.id,
          taskId: task.id,
        },
      });
    }

    if (isCompleted && planWithVehicle) {
      await prisma.workOrder.create({
        data: {
          number: `WO-${randomInt(1000, 9999)}-${new Date().getFullYear()}`,
          status: 'COMPLETED',
          totalCost: plan.estimatedCost
            ? plan.estimatedCost + randomInt(-1000, 2000)
            : randomInt(5000, 30000),
          notes: 'Работы выполнены согласно регламенту. Замечаний нет.',
          executorId: operator.id,
          vehicleId: planWithVehicle.vehicleId,
          performedAt: new Date(),
          tasks: {
            connect: { id: task.id },
          },
        },
      });
    }
  }

  console.log(
    'Сидирование успешно завершено. База данных готова к тестированию.',
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
