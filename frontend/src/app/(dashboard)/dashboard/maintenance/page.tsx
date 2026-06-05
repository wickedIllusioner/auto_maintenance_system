'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, CalendarDays, Loader2 } from 'lucide-react';

import { MaintenanceService } from '@/services/maintenance.service';
import { IMaintenancePlan } from '@/types/maintenance.interface';
import { useAuthStore } from '@/hooks/auth/useAuthStore';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CreatePlanDialog } from '@/components/maintenance/CreatePlanDialog';

// Вспомогательные функции для рендера
const getPriorityBadge = (priority: string) => {
  const map: Record<string, { label: string; color: string }> = {
    LOW: { label: 'Низкий', color: 'bg-slate-100 text-slate-700' },
    MEDIUM: { label: 'Средний', color: 'bg-blue-100 text-blue-700' },
    HIGH: { label: 'Высокий', color: 'bg-orange-100 text-orange-700' },
    CRITICAL: { label: 'Критичный', color: 'bg-red-100 text-red-700' },
  };
  const { label, color } = map[priority] || map.LOW;
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function MaintenancePage() {
  const user = useAuthStore((state) => state.user);
  
  const [plans, setPlans] = useState<IMaintenancePlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchPlans = async () => {
    try {
      setIsLoading(true);
      const data = await MaintenanceService.getAll();
      setPlans(data);
    } catch (error: any) {
      toast.error('Ошибка при загрузке регламентов');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Регламенты ТО</h2>
          <p className="text-sm text-slate-500">Правила и интервалы обслуживания автомобилей.</p>
        </div>
        
        {user && ['ADMIN', 'MANAGER'].includes(user.role) && (
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Создать регламент
          </Button>
        )}
      </div>

      <div className="border rounded-md bg-white">
        {isLoading ? (
          <div className="flex justify-center items-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : plans.length === 0 ? (
          <div className="flex flex-col justify-center items-center p-12 text-slate-500">
            <CalendarDays className="h-12 w-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">Нет регламентов</p>
            <p className="text-sm">Создайте первое правило для генерации задач ТО.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Название</TableHead>
                <TableHead>Транспорт</TableHead>
                <TableHead>Интервал</TableHead>
                <TableHead>Приоритет</TableHead>
                <TableHead>Тип</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id} className="hover:bg-slate-50">
                  <TableCell className="font-medium text-slate-900">
                    {plan.name}
                  </TableCell>
                  <TableCell>
                    {plan.vehicle ? (
                      <span className="text-sm">{plan.vehicle.brand} {plan.vehicle.model} <span className="text-slate-500 text-xs font-mono ml-1">({plan.vehicle.licensePlate})</span></span>
                    ) : '—'}
                  </TableCell>
                  <TableCell className="text-sm">
                    Каждые {plan.intervalValue} {plan.intervalType === 'MILEAGE' ? 'км' : 'дней'}
                  </TableCell>
                  <TableCell>
                    {getPriorityBadge(plan.priority)}
                  </TableCell>
                  <TableCell>
                    {plan.isRecurring ? (
                      <Badge variant="outline" className="text-slate-500">Циклично</Badge>
                    ) : (
                      <Badge variant="secondary">Разово</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CreatePlanDialog
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onSuccess={fetchPlans} 
      />
    </div>
  );
}