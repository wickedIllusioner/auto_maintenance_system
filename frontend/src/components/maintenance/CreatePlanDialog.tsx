'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

import { MaintenanceService } from '@/services/maintenance.service';
import { VehicleService } from '@/services/vehicle.service';
import { IVehicle } from '@/types/vehicle.interface';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

// --- Zod Схема валидации ---
const planSchema = z.object({
  name: z.string().min(3, 'Название слишком короткое'),
  description: z.string().optional(),
  intervalType: z.enum(['MILEAGE', 'TIME']),
  intervalValue: z.string().min(1, 'Укажите значение интервала'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  estimatedCost: z.string().optional(),
  isRecurring: z.boolean(),
  vehicleId: z.string().uuid('Выберите автомобиль'),
});

type PlanFormValues = z.infer<typeof planSchema>;

interface CreatePlanDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreatePlanDialog({ isOpen, onClose, onSuccess }: CreatePlanDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      intervalType: 'MILEAGE',
      priority: 'MEDIUM',
      isRecurring: false,
    },
  });

  // Загружаем активные ТС
  useEffect(() => {
    if (isOpen) {
      VehicleService.getAll(1, 1000)
        .then((response) => setVehicles(response.data.filter(v => v.isActive))) // Только активные машины
        .catch(() => toast.error('Не удалось загрузить автопарк'));
    } else {
      reset();
    }
  }, [isOpen, reset]);

  const onSubmit = async (values: PlanFormValues) => {
    try {
      setIsLoading(true);
      const payload = {
        ...values,
        intervalValue: Number(values.intervalValue),
        estimatedCost: values.estimatedCost ? Number(values.estimatedCost) : undefined,
      };

      await MaintenanceService.create(payload);
      
      toast.success('Регламент успешно создан!');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при создании регламента');
    } finally {
      setIsLoading(false);
    }
  };

  const FormGroup = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <div className="flex flex-col space-y-1.5 mb-4">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Новый регламент ТО</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-2">
          <FormGroup label="Название работ *" error={errors.name?.message}>
            <Input placeholder="Напр. Замена масла в ДВС" {...register('name')} />
          </FormGroup>

          <FormGroup label="Транспортное средство *" error={errors.vehicleId?.message}>
            <select 
              {...register('vehicleId')}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
            >
              <option value="">-- Выберите автомобиль --</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.brand} {v.model} ({v.licensePlate})
                </option>
              ))}
            </select>
          </FormGroup>

          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Тип интервала *" error={errors.intervalType?.message}>
              <select {...register('intervalType')} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="MILEAGE">По пробегу (км)</option>
                <option value="TIME">По времени (дни)</option>
              </select>
            </FormGroup>
            
            <FormGroup label="Значение интервала *" error={errors.intervalValue?.message}>
              <Input type="number" placeholder="10000" {...register('intervalValue')} />
            </FormGroup>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Приоритет *" error={errors.priority?.message}>
              <select {...register('priority')} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="LOW">Низкий</option>
                <option value="MEDIUM">Средний</option>
                <option value="HIGH">Высокий</option>
                <option value="CRITICAL">Критичный</option>
              </select>
            </FormGroup>

            <FormGroup label="Примерная стоимость (руб)" error={errors.estimatedCost?.message}>
              <Input type="number" placeholder="5000" {...register('estimatedCost')} />
            </FormGroup>
          </div>

          <div className="flex items-center justify-between p-3 border rounded-md mt-2">
            <div>
              <p className="text-sm font-medium text-slate-800">Повторяющаяся задача</p>
              <p className="text-xs text-slate-500">Автоматически создавать новую задачу после завершения текущей</p>
            </div>
            <Controller
              control={control}
              name="isRecurring"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Сохранение...' : 'Создать регламент'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}