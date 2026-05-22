import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordAdminHash = await bcrypt.hash('Admin12345', 10);
  const passwordManagerHash = await bcrypt.hash('Manager12345', 10);
  const passwordOperatorHash = await bcrypt.hash('Operator12345', 10);
  const passwordDriverHash = await bcrypt.hash('Driver12345', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@auto-fleet.com' },
    update: {
      passwordHash: passwordAdminHash,
    },
    create: {
      email: 'admin@auto-fleet.com',
      fullName: 'Главный Администратор',
      passwordHash: passwordAdminHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });
  console.log('Администратор создан:', admin.email);

  const manager = await prisma.user.upsert({
    where: { email: 'manager@auto-fleet.com' },
    update: {
      passwordHash: passwordManagerHash,
    },
    create: {
      email: 'manager@auto-fleet.com',
      fullName: 'Менеджер Системы',
      passwordHash: passwordManagerHash,
      role: Role.MANAGER,
      isActive: true,
    },
  });
  console.log('Менеджер создан:', manager.email);

  const operator = await prisma.user.upsert({
    where: { email: 'operator@auto-fleet.com' },
    update: {
      passwordHash: passwordManagerHash,
    },
    create: {
      email: 'operator@auto-fleet.com',
      fullName: 'Оператор Системы',
      passwordHash: passwordOperatorHash,
      role: Role.OPERATOR,
      isActive: true,
    },
  });
  console.log('Оператор создан:', operator.email);

  const driver = await prisma.user.upsert({
    where: { email: 'driver@auto-fleet.com' },
    update: {
      passwordHash: passwordDriverHash,
    },
    create: {
      email: 'driver@auto-fleet.com',
      fullName: 'Обычный Водитель',
      passwordHash: passwordDriverHash,
      role: Role.DRIVER,
      isActive: true,
    },
  });
  console.log('Водитель создан:', driver.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
