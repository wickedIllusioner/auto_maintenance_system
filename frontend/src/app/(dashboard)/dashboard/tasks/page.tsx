"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Wrench,
  Loader2,
  PlayCircle,
  CheckCircle2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { TaskService } from "@/services/task.service";
import { IMaintenanceTask, TaskStatus } from "@/types/task.interface";
import { useAuthStore } from "@/hooks/auth/useAuthStore";

import { CompleteTaskDialog } from "@/components/tasks/CompleteTaskDialog";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const getStatusBadge = (status: TaskStatus) => {
  const map: Record<TaskStatus, { label: string; color: string }> = {
    PENDING: { label: "Ожидает", color: "bg-slate-200 text-slate-700" },
    IN_PROGRESS: { label: "В работе", color: "bg-blue-100 text-blue-700" },
    COMPLETED: { label: "Завершено", color: "bg-green-100 text-green-700" },
    OVERDUE: { label: "Просрочено", color: "bg-red-100 text-red-700" },
    CANCELLED: { label: "Отменено", color: "bg-slate-100 text-slate-400" },
  };
  const { label, color } = map[status] || map.PENDING;
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function TasksPage() {
  const user = useAuthStore((state) => state.user);

  const [tasks, setTasks] = useState<IMaintenanceTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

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

  const fetchTasks = async () => {
    try {
      setIsFetching(true);
      const response = await TaskService.getAll(page, limit, debouncedSearch);
      setTasks(response.data);
      setTotalPages(response.meta.totalPages || 1);
    } catch (error: any) {
      toast.error("Ошибка при загрузке задач");
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch]);

  const handleTakeTask = async (id: string) => {
    try {
      await TaskService.updateStatus(id, "IN_PROGRESS");
      toast.success("Задача взята в работу");
      fetchTasks();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Ошибка");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Очередь ТО
            </h2>
            <p className="text-sm text-slate-500">
              Задачи на техническое обслуживание автопарка.
            </p>
          </div>
          {isFetching && !isLoading && (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            placeholder="Поиск по работам или ТС..."
            className="pl-9 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
            <p className="text-sm">
              Очередь на обслуживание пуста или по вашему запросу ничего не
              найдено.
            </p>
          </div>
        ) : (
          <>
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
                  <TableRow
                    key={task.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <TableCell>{getStatusBadge(task.status)}</TableCell>

                    <TableCell className="font-medium text-slate-900">
                      {task.plan.name}
                      {task.workOrder && (
                        <div className="text-xs font-mono text-slate-500 mt-1">
                          Заказ-наряд: {task.workOrder.number} <br />
                          Стоимость: {task.workOrder.totalCost.toLocaleString()}{" "}
                          ₽
                        </div>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="text-sm">
                        {task.plan.vehicle.brand} {task.plan.vehicle.model}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
                        {task.plan.vehicle.licensePlate}
                      </div>
                    </TableCell>

                    <TableCell className="text-sm text-slate-600">
                      {task.scheduledMileage ? (
                        <span>
                          При {task.scheduledMileage.toLocaleString()} км
                        </span>
                      ) : task.scheduledDate ? (
                        <span>
                          До{" "}
                          {new Date(task.scheduledDate).toLocaleDateString(
                            "ru-RU",
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      {user && ["OPERATOR", "ADMIN"].includes(user.role) ? (
                        <div className="flex justify-end gap-2">
                          {(task.status === "PENDING" ||
                            task.status === "OVERDUE") && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTakeTask(task.id)}
                            >
                              <PlayCircle className="mr-2 h-4 w-4 text-blue-600" />{" "}
                              В работу
                            </Button>
                          )}

                          {task.status === "IN_PROGRESS" && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => setCompletingTaskId(task.id)}
                            >
                              <CheckCircle2 className="mr-2 h-4 w-4" />{" "}
                              Завершить
                            </Button>
                          )}

                          {(task.status === "COMPLETED" ||
                            task.status === "CANCELLED") && (
                            <span className="text-xs text-slate-400">
                              Нет доступных действий
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Только для механика
                        </span>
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

      <CompleteTaskDialog
        taskId={completingTaskId}
        onClose={() => setCompletingTaskId(null)}
        onSuccess={fetchTasks}
      />
    </div>
  );
}
