'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Plus,
  MoreHorizontal,
  FileText,
  Pencil,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

import { VehicleService } from '@/services/vehicle.service';
import { useAuthStore } from "@/hooks/auth/useAuthStore";
import { CreateVehicleDialog } from '@/components/vehicles/CreateVehicleDialog';
import { EditVehicleDialog } from '@/components/vehicles/EditVehicleDialog';
import { IVehicle } from '@/types/vehicle.interface';
import {
  formatMaskedPlate,
  formatMaskedVin,
} from '@/utils/mask.util';

const CreateVehicleDialogComponent = CreateVehicleDialog as any;
const EditVehicleDialogComponent = EditVehicleDialog as any;

export default function VehiclesPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFetching, setIsFetching] = useState<boolean>(false);

  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [search, setSearch] = useState<string>('');

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingVehicle, setEditingVehicle] = useState<IVehicle | null>(null);

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const [unmaskedRows, setUnmaskedRows] = useState<Record<string, boolean>>({});

  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const toggleMask = (id: string) => {
    setUnmaskedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const fetchVehicles = useCallback(async () => {
    try {
      setIsFetching(true);
      const response = await VehicleService.getAll(page, 10, search);
      setVehicles(response.data || []);
      setTotalPages(response.meta?.totalPages || 1);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при загрузке ТС');
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVehicles();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchVehicles]);

  const handleRemove = async (id: string) => {
    if (!confirm('Вы уверены, что хотите списать данное транспортное средство?')) return;
    try {
      await VehicleService.delete(id);
      toast.success('Транспортное средство списано');
      fetchVehicles();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при списании ТС');
    } finally {
      setActiveMenuId(null);
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await VehicleService.restore(id);
      toast.success('Транспортное средство восстановлено');
      fetchVehicles();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при восстановлении ТС');
    } finally {
      setActiveMenuId(null);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Автопарк
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Управление транспортными средствами организации
          </p>
        </div>

        {isPrivileged && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            <Plus className="h-4 w-4" />
            Добавить ТС
          </button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Поиск по марке, модели, VIN, гос.номеру..."
          className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-neutral-100"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
              <tr>
                <th className="px-5 py-3.5">Марка и Модель</th>
                <th className="px-5 py-3.5">Гос. номер</th>
                <th className="px-5 py-3.5">VIN-номер</th>
                <th className="px-5 py-3.5">Пробег</th>
                <th className="px-5 py-3.5">Статус</th>
                <th className="px-5 py-3.5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-500">
                    Загрузка списка автопарка...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-500">
                    Транспортные средства не найдены
                  </td>
                </tr>
              ) : (
                vehicles.map((car) => {
                  const isVisible = !!unmaskedRows[car.id];

                  return (
                    <tr key={car.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50">
                      <td className="px-5 py-4 font-medium text-neutral-900 dark:text-neutral-100">
                        {car.brand} {car.model}
                      </td>

                      <td className="px-5 py-4">
                        <div className="inline-flex items-center gap-2 font-mono text-xs">
                          <span className="rounded bg-neutral-100 px-2 py-1 font-semibold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                            {formatMaskedPlate(car.licensePlate, isVisible)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleMask(car.id)}
                            className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                            title={isVisible ? 'Скрыть номер' : 'Показать номер'}
                          >
                            {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="inline-flex items-center gap-2 font-mono text-xs text-neutral-500">
                          <span className="rounded bg-neutral-50 px-2 py-1 dark:bg-neutral-900">
                            {formatMaskedVin(car.vin, isVisible)}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-neutral-700 dark:text-neutral-300">
                        {(car.currentMileage ?? 0).toLocaleString()} км
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            car.isActive
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400'
                          }`}
                        >
                          {car.isActive ? 'Активен' : 'Списан'}
                        </span>
                      </td>

                      <td className="relative px-5 py-4 text-right">
                        <button
                          onClick={() => setActiveMenuId(activeMenuId === car.id ? null : car.id)}
                          className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {activeMenuId === car.id && (
                          <div className="absolute right-5 top-12 z-20 w-40 rounded-lg border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                router.push(`/dashboard/vehicles/${car.id}`);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Сведения
                            </button>

                            {isPrivileged && (
                              <>
                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    setEditingVehicle(car);
                                  }}
                                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Изменить
                                </button>

                                {car.isActive ? (
                                  <button
                                    onClick={() => handleRemove(car.id)}
                                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Списать
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleRestore(car.id)}
                                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Восстановить
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3 text-xs text-neutral-500 dark:border-neutral-800">
          <span>
            Страница {page} из {totalPages || 1}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-3 py-1.5 disabled:opacity-50 dark:border-neutral-700"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Назад
            </button>
            <button
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-3 py-1.5 disabled:opacity-50 dark:border-neutral-700"
            >
              Вперед
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {isCreateOpen && (
        <CreateVehicleDialogComponent
          open={isCreateOpen}
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onOpenChange={setIsCreateOpen}
          setIsOpen={setIsCreateOpen}
          onSuccess={fetchVehicles}
        />
      )}

      {editingVehicle && (
        <EditVehicleDialogComponent
          open={!!editingVehicle}
          isOpen={!!editingVehicle}
          vehicle={editingVehicle}
          onClose={() => setEditingVehicle(null)}
          onOpenChange={(open: boolean) => !open && setEditingVehicle(null)}
          onSuccess={fetchVehicles}
        />
      )}
    </div>
  );
}