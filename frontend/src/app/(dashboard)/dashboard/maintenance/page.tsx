"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  CalendarDays,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { MaintenanceService } from "@/services/maintenance.service";
import { IMaintenancePlan } from "@/types/maintenance.interface";
import { useAuthStore } from "@/hooks/auth/useAuthStore";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreatePlanDialog } from "@/components/maintenance/CreatePlanDialog";

const getPriorityBadge = (priority: string) => {
  const map: Record<string, { label: string; color: string }> = {
    LOW: { label: "Низкий", color: "bg-slate-100 text-slate-700" },
    MEDIUM: { label: "Средний", color: "bg-blue-100 text-blue-700" },
    HIGH: { label: "Высокий", color: "bg-orange-100 text-orange-700" },
    CRITICAL: { label: "Критичный", color: "bg-red-100 text-red-700" },
  };
  const { label, color } = map[priority] || map.LOW;
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function MaintenancePage() {
  const user = useAuthStore((state) => state.user);

  const [plans, setPlans] = useState<IMaintenancePlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const limit = 10;

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const fetchPlans = async () => {
    try {
      setIsFetching(true);
      const response = await MaintenanceService.getAll(
        page,
        limit,
        debouncedSearch,
      );
      setPlans(response.data);
      setTotalPages(response.meta.totalPages || 1);
    } catch (error: any) {
      toast.error("Ошибка при загрузке регламентов");
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Регламенты ТО
            </h2>
            <p className="text-sm text-slate-500">
              Правила и интервалы обслуживания автомобилей.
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
              placeholder="Поиск по названию или ТС..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {user && ["ADMIN", "MANAGER"].includes(user.role) && (
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Создать регламент
            </Button>
          )}
        </div>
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
            <p className="text-sm">Регламенты не найдены или список пуст.</p>
          </div>
        ) : (
          <>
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
                  <TableRow
                    key={plan.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <TableCell className="font-medium text-slate-900">
                      {plan.name}
                    </TableCell>
                    <TableCell>
                      {plan.vehicle ? (
                        <span className="text-sm">
                          {plan.vehicle.brand} {plan.vehicle.model}{" "}
                          <span className="text-slate-500 text-xs font-mono ml-1">
                            ({plan.vehicle.licensePlate})
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      Каждые {plan.intervalValue}{" "}
                      {plan.intervalType === "MILEAGE" ? "км" : "дней"}
                    </TableCell>
                    <TableCell>{getPriorityBadge(plan.priority)}</TableCell>
                    <TableCell>
                      {plan.isRecurring ? (
                        <Badge variant="outline" className="text-slate-500">
                          Циклично
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Разово</Badge>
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

      <CreatePlanDialog
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchPlans()}
      />
    </div>
  );
}
