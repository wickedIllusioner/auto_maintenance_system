"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";

import { VehicleService } from "@/services/vehicle.service";
import { UserService } from '@/services/user.service';
import { IUser } from '@/types/user.interface';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// --- 1. Zod Схема (схожа с твоим CreateVehicleDto) ---
const vehicleSchema = z.object({
  brand: z.string().min(2, "Минимум 2 символа"),
  model: z.string().min(1, "Укажите модель"),
  licensePlate: z.string().min(6, "Укажите гос. номер (напр. А123АА77)"),
  vin: z.string().length(17, "VIN должен содержать ровно 17 символов"),
  // Делаем их строками на фронтенде, чтобы не было проблем с пустыми полями
  year: z.string().optional(),
  currentMileage: z.string().optional(),
  ownerId: z.string().uuid("Выберите владельца"),
});

type VehicleFormValues = z.infer<typeof vehicleSchema>;

// --- Пропсы компонента ---
interface CreateVehicleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void; // Функция, чтобы обновить таблицу после создания
}

export function CreateVehicleDialog({
  isOpen,
  onClose,
  onSuccess,
}: CreateVehicleDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<IUser[]>([]);

  // Инициализация формы
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
  });

  // Загружаем список пользователей при открытии модалки
  useEffect(() => {
    if (isOpen) {
      UserService.getAll(1, 100) // Увеличили лимит до 100, чтобы получить всех водителей
        .then((response) => setUsers(response.data || []))
        .catch(() => toast.error("Не удалось загрузить список водителей"));
    } else {
      // Сбрасываем форму при закрытии окна
      reset();
    }
  }, [isOpen, reset]);

  // Обработчик отправки
  const onSubmit = async (values: VehicleFormValues) => {
    try {
      setIsLoading(true);

      // Преобразуем строковые числа обратно в Number для бэкенда
      const payload = {
        ...values,
        year: values.year ? Number(values.year) : undefined,
        currentMileage: values.currentMileage
          ? Number(values.currentMileage)
          : undefined,
      };

      await VehicleService.create(payload);

      toast.success("Автомобиль успешно добавлен в автопарк!");
      onSuccess(); // Обновляем таблицу
      onClose(); // Закрываем окно
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Ошибка при создании ТС");
    } finally {
      setIsLoading(false);
    }
  };

  // Вспомогательный компонент для полей формы
  const FormGroup = ({
    label,
    error,
    children,
  }: {
    label: string;
    error?: string;
    children: React.ReactNode;
  }) => (
    <div className="flex flex-col space-y-1.5 mb-4">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Добавление транспортного средства</DialogTitle>
          <DialogDescription>
            Заполните данные автомобиля. VIN-номер должен содержать ровно 17
            символов.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Марка *" error={errors.brand?.message}>
              <Input placeholder="Toyota" {...register("brand")} />
            </FormGroup>

            <FormGroup label="Модель *" error={errors.model?.message}>
              <Input placeholder="Camry" {...register("model")} />
            </FormGroup>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormGroup
              label="Гос. номер *"
              error={errors.licensePlate?.message}
            >
              <Input placeholder="А123АА77" {...register("licensePlate")} />
            </FormGroup>

            <FormGroup label="VIN-номер *" error={errors.vin?.message}>
              <Input placeholder="JT123456789012345" {...register("vin")} />
            </FormGroup>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Год выпуска" error={errors.year?.message}>
              <Input type="number" placeholder="2022" {...register("year")} />
            </FormGroup>

            <FormGroup
              label="Пробег (км)"
              error={errors.currentMileage?.message}
            >
              <Input
                type="number"
                placeholder="15000"
                {...register("currentMileage")}
              />
            </FormGroup>
          </div>

          <FormGroup
            label="Владелец (Водитель) *"
            error={errors.ownerId?.message}
          >
            {/* Используем нативный select со стилями Shadcn для надежности */}
            <select
              {...register("ownerId")}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
            >
              <option value="">-- Выберите сотрудника --</option>
              {(Array.isArray(users) ? users : []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role})
                </option>
              ))}
            </select>
          </FormGroup>

          <div className="flex justify-end gap-3 mt-6">
            <Button
              className="cursor-pointer"
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Отмена
            </Button>
            <Button
              className="cursor-pointer"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? "Сохранение..." : "Добавить ТС"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
