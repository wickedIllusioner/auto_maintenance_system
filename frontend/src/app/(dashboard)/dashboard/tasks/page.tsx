'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Wrench, Loader2 } from 'lucide-react';

import { TaskService } from '@/services/task.service';
import { IMaintenanceTask, TaskStatus } from '@/types/task.interface';
import { useAuthStore } from '@/hooks/auth/useAuthStore';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Функция для красивого отображения статусов
const getStatusBadge = (status: TaskStatus) => {
  const map: Record<TaskStatus, { label: string; color: string }> = {
    PENDING: { label: 'Ожидает', color: 'bg-slate-200 text-slate-700' },
    IN_PROGRESS: { label: 'В работе', color: 'bg-blue-100 text-blue-700' },
    COMPLETED: { label: 'Завершено', color: 'bg-green-100 text-green-700' },
    OVERDUE: { label: 'Просрочено', color: 'bg-red-100 text-red-700' },
    CANCELLED: { label: 'Отменено', color: 'bg-slate-100 text-slate-400' },
  };
  const { label, color } = map[status];
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function TasksPage() {
  const user = useAuthStore((state) => state.user);
  
  const [tasks, setTasks] = useState<IMaintenanceTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      setIsLoading(true);
      const data = await TaskService.getAll();
      setTasks(data);
    } catch (error: any) {
      toast.error('Ошибка при загрузке задач');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Очередь ТО</h2>
          <p className="text-sm text-slate-500">Задачи на техническое обслуживание автопарка.</p>
        </div>
      </div>

      <div className="border rounded-md bg-white">
        {isLoading ? (
          <div className="flex justify-center items-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col justify-center items-center p-12 text-slate-500">
            <Wrench className="h-12 w-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">Нет активных задач</p>
            <p className="text-sm">Очередь на обслуживание пуста.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Статус</TableHead>
                <TableHead>Работы (Регламент)</TableHead>
                <TableHead>Автомобиль</TableHead>
                <TableHead>Условие</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => (
                <TableRow key={task.id} className="hover:bg-slate-50 transition-colors">
                  <TableCell>{getStatusBadge(task.status)}</TableCell>
                  
                  <TableCell className="font-medium text-slate-900">
                    {task.plan.name}
                    {task.workOrder && (
                      <div className="text-xs font-mono text-slate-500 mt-1">
                        Заказ-наряд: {task.workOrder.number}
                      </div>
                    )}
                  </TableCell>
                  
                  <TableCell>
                    <div className="text-sm">{task.plan.vehicle.brand} {task.plan.vehicle.model}</div>
                    <div className="text-xs font-mono text-slate-500">{task.plan.vehicle.licensePlate}</div>
                  </TableCell>
                  
                  <TableCell className="text-sm text-slate-600">
                    {task.scheduledMileage ? (
                      <span>При {task.scheduledMileage.toLocaleString()} км</span>
                    ) : task.scheduledDate ? (
                      <span>До {new Date(task.scheduledDate).toLocaleDateString('ru-RU')}</span>
                    ) : '—'}
                  </TableCell>

                  <TableCell className="text-right">
                    {/* кнопки действий в следующем шаге */}
                    <span className="text-xs text-slate-400">Нет доступных действий</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* CompleteTaskDialog */}
    </div>
  );
}