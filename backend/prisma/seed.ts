import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool as any);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash('Admin12345', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@auto-fleet.com' },
    update: {
      passwordHash: passwordHash,
    },
    create: {
      email: 'admin@auto-fleet.com',
      fullName: 'Главный Администратор',
      passwordHash: passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  console.log('Пользователь создан:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
