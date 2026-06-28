'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

import { VehicleService } from '@/services/vehicle.service';
import { UserService } from '@/services/user.service';
import { IUser } from '@/types/user.interface';
import { IVehicle } from '@/types/vehicle.interface';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const editVehicleSchema = z.object({
  brand: z.string().min(2, 'Минимум 2 символа'),
  model: z.string().min(1, 'Укажите модель'),
  licensePlate: z.string().min(6, 'Укажите гос. номер'),
  vin: z.string().length(17, 'VIN должен содержать ровно 17 символов'),
  year: z.string().optional(),
  currentMileage: z.string().optional(),
  ownerId: z.string().uuid('Выберите владельца'),
});

type EditVehicleFormValues = z.infer<typeof editVehicleSchema>;

interface EditVehicleDialogProps {
  vehicle: IVehicle | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditVehicleDialog({ vehicle, isOpen, onClose, onSuccess }: EditVehicleDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<IUser[]>([]);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<EditVehicleFormValues>({
    resolver: zodResolver(editVehicleSchema),
  });

  useEffect(() => {
    if (isOpen) {
      UserService.getAll(1, 100).then((response) => { // Увеличили лимит до 100, чтобы получить всех водителей
        setUsers(response.data || []);
      }).catch(() => toast.error('Ошибка загрузки водителей'));
      
      // Заполняем форму текущими данными
      if (vehicle) {
        reset({
          brand: vehicle.brand,
          model: vehicle.model,
          licensePlate: vehicle.licensePlate,
          vin: vehicle.vin,
          year: vehicle.year ? String(vehicle.year) : '',
          currentMileage: vehicle.currentMileage ? String(vehicle.currentMileage) : '',
          ownerId: vehicle.ownerId,
        });
      }
    }
  }, [isOpen, vehicle, reset]);

  const onSubmit = async (values: EditVehicleFormValues) => {
    if (!vehicle) return;
    try {
      setIsLoading(true);
      const payload = {
        ...values,
        year: values.year ? Number(values.year) : undefined,
        currentMileage: values.currentMileage ? Number(values.currentMileage) : undefined,
      };

      await VehicleService.update(vehicle.id, payload);
      toast.success('Данные автомобиля обновлены!');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при обновлении ТС');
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
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader><DialogTitle>Редактирование ТС</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Марка *" error={errors.brand?.message}>
              <Input placeholder="Toyota" {...register('brand')} />
            </FormGroup>
            <FormGroup label="Модель *" error={errors.model?.message}>
              <Input placeholder="Camry" {...register('model')} />
            </FormGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Гос. номер *" error={errors.licensePlate?.message}>
              <Input placeholder="А123АА77" {...register('licensePlate')} />
            </FormGroup>
            <FormGroup label="VIN-номер *" error={errors.vin?.message}>
              <Input placeholder="JT123456789012345" {...register('vin')} />
            </FormGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Год выпуска" error={errors.year?.message}>
              <Input type="number" placeholder="2022" {...register('year')} />
            </FormGroup>
            <FormGroup label="Пробег (км)" error={errors.currentMileage?.message}>
              <Input type="number" placeholder="15000" {...register('currentMileage')} />
            </FormGroup>
          </div>
          <FormGroup label="Владелец (Водитель) *" error={errors.ownerId?.message}>
            <select {...register('ownerId')} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="">-- Выберите сотрудника --</option>
              {(Array.isArray(users) ? users : []).map((u) => (
                <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
              ))}
            </select>
          </FormGroup>
          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? 'Сохранение...' : 'Сохранить'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}