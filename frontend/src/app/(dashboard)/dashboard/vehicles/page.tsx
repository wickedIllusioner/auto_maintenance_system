"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import {
  Plus,
  Car,
  Loader2,
  Trash2,
  Pencil,
  Search,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  FileText,
  RotateCcw,
} from "lucide-react";

import { VehicleService } from "@/services/vehicle.service";
import { IVehicle } from "@/types/vehicle.interface";
import { useAuthStore } from "@/hooks/auth/useAuthStore";

import { CreateVehicleDialog } from "@/components/vehicles/CreateVehicleDialog";
import { EditVehicleDialog } from "@/components/vehicles/EditVehicleDialog";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function VehiclesPage() {
  const user = useAuthStore((state) => state.user);

  const [vehicles, setVehicles] = useState<IVehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [editingVehicle, setEditingVehicle] = useState<IVehicle | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const limit = 10;

  const fetchVehicles = async () => {
    try {
      setIsFetching(true);
      const response = await VehicleService.getAll(page, limit, search);
      setVehicles(response.data);
      setTotalPages(response.meta.totalPages || 1);
      setSelectedIds([]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Ошибка при загрузке ТС");
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchVehicles();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    fetchVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) setSelectedIds(vehicles.map((v) => v.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (checked: boolean, id: string) => {
    if (checked) setSelectedIds((prev) => [...prev, id]);
    else
      setSelectedIds((prev) => prev.filter((selectedId) => selectedId !== id));
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Вы уверены, что хотите списать ${selectedIds.length} ТС?`,
      )
    )
      return;
    try {
      setIsLoading(true);
      await Promise.all(selectedIds.map((id) => VehicleService.delete(id)));
      toast.success("Транспортные средства успешно списаны");
      await fetchVehicles();
    } catch (error: any) {
      toast.error("Произошла ошибка при удалении ТС");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSingle = async (id: string) => {
    if (!window.confirm("Вы уверены, что хотите списать это ТС?")) return;
    try {
      setIsLoading(true);
      await VehicleService.delete(id);
      toast.success("Транспортное средство успешно списано");
      await fetchVehicles();
    } catch (error: any) {
      toast.error("Произошла ошибка при удалении ТС");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestoreSingle = async (id: string) => {
    if (!window.confirm("Вы уверены, что хотите восстановить это ТС?")) return;
    try {
      setIsLoading(true);
      await VehicleService.restore(id);
      toast.success("Транспортное средство успешно восстановлено");
      await fetchVehicles();
    } catch (error: any) {
      toast.error("Произошла ошибка при восстановлении ТС");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Автопарк
            </h2>
            <p className="text-sm text-slate-500">
              Управление транспортными средствами организации.
            </p>
          </div>
          {isFetching && !isLoading && (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Поиск по ТС..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {selectedIds.length > 0 && user?.role === "ADMIN" && (
            <Button variant="destructive" onClick={handleBulkDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Списать ({selectedIds.length})
            </Button>
          )}

          {user && ["ADMIN", "MANAGER"].includes(user.role) && (
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Добавить ТС
            </Button>
          )}
        </div>
      </div>

      <div className="border rounded-md bg-white">
        {isLoading && vehicles.length === 0 ? (
          <div className="flex justify-center items-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : vehicles.length === 0 ? (
          <div className="flex flex-col justify-center items-center p-12 text-slate-500">
            <Car className="h-12 w-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">Нет данных</p>
            <p className="text-sm">Транспортные средства не найдены.</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="w-[50px]">
                    {user?.role === "ADMIN" && (
                      <Checkbox
                        checked={
                          selectedIds.length === vehicles.length &&
                          vehicles.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    )}
                  </TableHead>
                  <TableHead>Марка и Модель</TableHead>
                  <TableHead>Гос. Номер</TableHead>
                  <TableHead>VIN-номер</TableHead>
                  <TableHead>Пробег</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((vehicle) => (
                  <TableRow
                    key={vehicle.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <TableCell>
                      {user?.role === "ADMIN" && (
                        <Checkbox
                          checked={selectedIds.includes(vehicle.id)}
                          onCheckedChange={(checked) =>
                            handleSelectOne(checked as boolean, vehicle.id)
                          }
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
                      {vehicle.currentMileage
                        ? `${vehicle.currentMileage.toLocaleString()} км`
                        : "—"}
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
                    <TableCell className="text-right">
                      {user && ["ADMIN", "MANAGER"].includes(user.role) ? (
                        <DropdownMenu>
                          {/* @ts-ignore */}
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <Link href={`/dashboard/vehicles/${vehicle.id}`}>
                              <DropdownMenuItem className="cursor-pointer">
                                <FileText className="mr-2 h-4 w-4 text-blue-600" />
                                Сведения
                              </DropdownMenuItem>
                            </Link>
                            <DropdownMenuItem
                              className="cursor-pointer"
                              onClick={() => setEditingVehicle(vehicle)}
                            >
                              <Pencil className="mr-2 h-4 w-4 text-slate-600" />
                              Изменить
                            </DropdownMenuItem>
                            {vehicle.isActive ? (
                              <DropdownMenuItem
                                className="text-red-600 cursor-pointer"
                                onClick={() => handleDeleteSingle(vehicle.id)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Списать
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                className="text-green-600 cursor-pointer"
                                onClick={() => handleRestoreSingle(vehicle.id)}
                              >
                                <RotateCcw className="mr-2 h-4 w-4" />
                                Восстановить
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Link href={`/dashboard/vehicles/${vehicle.id}`}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-slate-500 hover:text-blue-600"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-slate-50/50">
                <div className="text-sm text-slate-500">
                  Страница {page} из {totalPages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Назад
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Вперед <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <CreateVehicleDialog
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={fetchVehicles}
      />

      <EditVehicleDialog
        vehicle={editingVehicle}
        isOpen={!!editingVehicle}
        onClose={() => setEditingVehicle(null)}
        onSuccess={fetchVehicles}
      />
    </div>
  );
}
