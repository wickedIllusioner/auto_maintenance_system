import { 
  Car, 
  CalendarDays, 
  Wrench, 
  BarChart3, 
  Users, 
  ShieldAlert 
} from 'lucide-react';
// import { Role } from '@prisma/client'; // Если нет доступа к @prisma/client, используй тип 'ADMIN' | 'MANAGER' | 'OPERATOR' | 'DRIVER'

export interface NavItem {
  title: string;
  href: string;
  icon: any;
  roles: string[]; // Массив ролей, которым доступен этот пункт
}

export const navigationConfig: NavItem[] = [
  {
    title: 'Автопарк',
    href: '/dashboard/vehicles',
    icon: Car,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Мое авто',
    href: '/dashboard/my-vehicle',
    icon: Car,
    roles: ['DRIVER'],
  },
  {
    title: 'Регламенты ТО',
    href: '/dashboard/maintenance',
    icon: CalendarDays,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Задачи ТО',
    href: '/dashboard/tasks',
    icon: Wrench,
    roles: ['ADMIN', 'MANAGER', 'OPERATOR'],
  },
  {
    title: 'Аналитика',
    href: '/dashboard/reports',
    icon: BarChart3,
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    title: 'Сотрудники',
    href: '/dashboard/users',
    icon: Users,
    roles: ['ADMIN'],
  },
  {
    title: 'Журнал аудита',
    href: '/dashboard/audit',
    icon: ShieldAlert,
    roles: ['ADMIN'],
  },
];