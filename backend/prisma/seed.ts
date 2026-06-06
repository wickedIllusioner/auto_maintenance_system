import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role, ActionType } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { randomBytes } from 'crypto';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];
const generateVin = () => randomBytes(8).toString('hex').toUpperCase() + '1';
const generatePlate = () => {
  const letters = 'АВЕКМНОРСТУХ';
  return `${randomItem(letters.split(''))}${randomInt(100, 999)}${randomItem(letters.split(''))}${randomItem(letters.split(''))}${randomInt(10, 199)}`;
};

async function main() {
  console.log('Очистка базы данных...');
  
  // Сначала обновляем все задачи и наряды чтобы можно было удалить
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
  const admin = await prisma.user.create({
    data: {
      email: 'admin@auto-fleet.com',
      fullName: 'Главный Администратор',
      passwordHash: defaultPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@auto-fleet.com',
      fullName: 'Менеджер Системы',
      passwordHash: defaultPasswordHash,
      role: Role.MANAGER,
      isActive: true,
    },
  });

  const operators = await Promise.all(
    Array.from({ length: 5 }).map((_, i) =>
      prisma.user.create({
        data: {
          email: `operator${i + 1}@auto-fleet.com`,
          fullName: `Механик ${i + 1}`,
          passwordHash: defaultPasswordHash,
          role: Role.OPERATOR,
          isActive: true,
        },
      }),
    ),
  );

  console.log('Генерация водителей (20 записей)...');
  const drivers = await Promise.all(
    Array.from({ length: 20 }).map((_, i) =>
      prisma.user.create({
        data: {
          email: `driver${i + 1}@auto-fleet.com`,
          fullName: `Водитель ${i + 1}`,
          passwordHash: defaultPasswordHash,
          role: Role.DRIVER,
          isActive: true,
        },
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

  const vehicles = await Promise.all(
    Array.from({ length: 25 }).map((_, i) => {
      const car = randomItem(brandsAndModels);
      return prisma.vehicle.create({
        data: {
          brand: car.brand,
          model: car.model,
          licensePlate: generatePlate(),
          vin: generateVin(),
          year: randomInt(2015, 2024),
          currentMileage: randomInt(10000, 150000),
          isActive: randomInt(1, 10) > 1,
          ownerId: randomItem(drivers).id,
        },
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
          isRecurring: true, // Все регламенты повторяющиеся, чтобы не сработал триггер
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
