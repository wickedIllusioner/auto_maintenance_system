'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Car, Loader2, Gauge, AlertCircle } from 'lucide-react';

import { VehicleService } from '@/services/vehicle.service';
import { IVehicle } from '@/types/vehicle.interface';
import { useAuthStore } from '@/hooks/auth/useAuthStore';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

// Валидация для формы пробега
const mileageSchema = z.object({
  mileage: z.string().min(1, 'Укажите пробег'),
});

type MileageFormValues = z.infer<typeof mileageSchema>;

export default function MyVehiclePage() {
  const user = useAuthStore((state) => state.user);
  
  const [vehicle, setVehicle] = useState<IVehicle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<MileageFormValues>({
    resolver: zodResolver(mileageSchema),
  });

  const fetchMyVehicle = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      // Запрашиваем все машины и ищем ту, которая привязана к текущему водителю
      const allVehicles = await VehicleService.getAll(1, 1000);
      const myCar = allVehicles.data.find((v) => v.ownerId === user.id);
      
      setVehicle(myCar || null);
    } catch (error: any) {
      toast.error('Не удалось загрузить данные автомобиля');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyVehicle();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Обработчик обновления пробега
  const onSubmit = async (values: MileageFormValues) => {
    if (!vehicle) return;

    const newMileage = Number(values.mileage);

    // Логическая проверка на фронтенде: пробег не может скручиваться назад
    if (vehicle.currentMileage && newMileage < vehicle.currentMileage) {
      toast.error('Новый пробег не может быть меньше текущего!');
      return;
    }

    try {
      setIsUpdating(true);
      await VehicleService.updateMileage(vehicle.id, newMileage);
      toast.success('Пробег успешно обновлен!');
      reset();
      fetchMyVehicle(); // Обновляем данные на странице
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при обновлении пробега');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Если за водителем не закреплен автомобиль
  if (!vehicle) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <AlertCircle className="h-16 w-16 text-orange-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900">Автомобиль не назначен</h2>
        <p className="text-slate-500 mt-2 max-w-md">
          Администратор еще не закрепил за вами транспортное средство. Пожалуйста, обратитесь к руководству.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Мое транспортное средство</h2>
        <p className="text-sm text-slate-500">Сведения об автомобиле и обновление показаний одометра.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Карточка с информацией об авто */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Car className="h-5 w-5 text-blue-600" />
              {vehicle.brand} {vehicle.model}
            </CardTitle>
            <CardDescription>Основная информация</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-slate-500">Государственный номер</p>
              <p className="text-lg font-mono font-semibold text-slate-900">{vehicle.licensePlate}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">VIN-номер</p>
              <p className="font-mono text-slate-700">{vehicle.vin}</p>
            </div>
            <div className="flex items-center justify-between border-t pt-4">
              <div>
                <p className="text-sm text-slate-500">Год выпуска</p>
                <p className="font-medium">{vehicle.year || '—'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Статус</p>
                {vehicle.isActive ? (
                  <span className="text-green-600 font-medium">Активен</span>
                ) : (
                  <span className="text-red-600 font-medium">В ремонте / Списан</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Карточка обновления пробега */}
        <Card className="shadow-sm border-blue-100 bg-blue-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-blue-600" />
              Показания одометра
            </CardTitle>
            <CardDescription>Регулярно обновляйте пробег для генерации задач ТО</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <p className="text-sm text-slate-500">Текущий зафиксированный пробег</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {vehicle.currentMileage ? vehicle.currentMileage.toLocaleString() : '0'} <span className="text-lg text-slate-500 font-normal">км</span>
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Новое значение (км)</label>
                <div className="flex gap-3">
                  <div className="w-full flex flex-col">
                    <Input 
                      type="number" 
                      placeholder="Напр. 15500" 
                      className="bg-white"
                      {...register('mileage')} 
                    />
                    {errors.mileage && (
                      <span className="text-xs text-red-500 mt-1">{errors.mileage.message}</span>
                    )}
                  </div>
                  <Button type="submit" disabled={isUpdating || !vehicle.isActive}>
                    {isUpdating ? 'Сохранение...' : 'Обновить'}
                  </Button>
                </div>
              </div>
              {!vehicle.isActive && (
                <p className="text-xs text-orange-600 mt-2">
                  Обновление пробега недоступно, так как автомобиль списан или находится в долгом ремонте.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}