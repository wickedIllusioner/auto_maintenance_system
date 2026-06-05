'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Car, Loader2, Trash2 } from 'lucide-react'; // <-- Добавили Trash2

import { VehicleService } from '@/services/vehicle.service';
import { IVehicle } from '@/types/vehicle.interface';
import { useAuthStore } from '@/hooks/auth/useAuthStore';

import { CreateVehicleDialog } from '@/components/vehicles/CreateVehicleDialog';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox'; // <-- Добавили Checkbox
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function VehiclesPage() {
  const user = useAuthStore((state) => state.user);
  
  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // --- НОВОЕ: Состояние для чекбоксов ---
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const fetchVehicles = async () => {
    try {
      setIsLoading(true);
      const data = await VehicleService.getAll();
      setVehicles(data);
      setSelectedIds([]); // Сбрасываем выделение при обновлении данных
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при загрузке ТС');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  // --- НОВОЕ: Логика выделения чекбоксов ---
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Выделяем все ID
      setSelectedIds(vehicles.map((v) => v.id));
    } else {
      // Снимаем выделение
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (checked: boolean, id: string) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((selectedId) => selectedId !== id));
    }
  };

  // --- НОВОЕ: Логика массового удаления ---
  const handleBulkDelete = async () => {
    if (!window.confirm(`Вы уверены, что хотите списать ${selectedIds.length} ТС?`)) {
      return;
    }

    try {
      setIsLoading(true);
      // Запускаем удаление всех выбранных ТС параллельно
      await Promise.all(selectedIds.map((id) => VehicleService.delete(id)));
      toast.success('Транспортные средства успешно списаны');
      await fetchVehicles(); // Обновляем таблицу
    } catch (error: any) {
      toast.error('Произошла ошибка при удалении ТС');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Шапка страницы */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Автопарк</h2>
          <p className="text-sm text-slate-500">Управление транспортными средствами организации.</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* НОВОЕ: Кнопка удаления (появляется только если есть выделенные ТС и юзер - АДМИН) */}
          {selectedIds.length > 0 && user?.role === 'ADMIN' && (
            <Button variant="destructive" onClick={handleBulkDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Удалить ({selectedIds.length})
            </Button>
          )}

          {user && ['ADMIN', 'MANAGER'].includes(user.role) && (
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Добавить ТС
            </Button>
          )}
        </div>
      </div>

      <div className="border rounded-md bg-white">
        {isLoading ? (
          <div className="flex justify-center items-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : vehicles.length === 0 ? (
          <div className="flex flex-col justify-center items-center p-12 text-slate-500">
            <Car className="h-12 w-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">Нет данных</p>
            <p className="text-sm">Транспортные средства еще не добавлены в систему.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                {/* НОВОЕ: Чекбокс в заголовке для выделения всех */}
                <TableHead className="w-[50px]">
                  {user?.role === 'ADMIN' && (
                    <Checkbox 
                      checked={selectedIds.length === vehicles.length && vehicles.length > 0}
                      onCheckedChange={handleSelectAll}
                      aria-label="Выделить все"
                    />
                  )}
                </TableHead>
                <TableHead>Марка и Модель</TableHead>
                <TableHead>Гос. Номер</TableHead>
                <TableHead>VIN-номер</TableHead>
                <TableHead>Пробег</TableHead>
                <TableHead>Статус</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicles.map((vehicle) => (
                <TableRow key={vehicle.id} className="hover:bg-slate-50 transition-colors">
                  {/* НОВОЕ: Чекбокс для конкретной строки */}
                  <TableCell>
                    {user?.role === 'ADMIN' && (
                      <Checkbox 
                        checked={selectedIds.includes(vehicle.id)}
                        onCheckedChange={(checked) => handleSelectOne(checked as boolean, vehicle.id)}
                        aria-label={`Выделить ${vehicle.licensePlate}`}
                      />
                    )}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">
                    {vehicle.brand} {vehicle.model}
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-1 bg-slate-100 rounded-md border text-sm font-mono text-slate-700">
                      {vehicle.licensePlate}
                    </span>
                  </TableCell>
                  <TableCell className="text-slate-500 font-mono text-xs">
                    {vehicle.vin}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {vehicle.currentMileage ? `${vehicle.currentMileage.toLocaleString()} км` : '—'}
                  </TableCell>
                  <TableCell>
                    {vehicle.isActive ? (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                        Активен
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                        Списан
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CreateVehicleDialog 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onSuccess={fetchVehicles} 
      />
    </div>
  );
}