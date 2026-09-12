"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { toast } from "sonner";
import {
  ShieldAlert,
  Loader2,
  History,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react";

import { AuditService } from "@/services/audit.service";
import { IAuditLog, AuditAction } from "@/types/audit.interface";
import { useAuthStore } from "@/hooks/auth/useAuthStore";
import { formatMaskedEmail } from "@/utils/mask.util";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const formatDate = (dateString: string | Date | undefined) => {
  if (!dateString) return "—";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "—";
    return format(date, "dd MMM yyyy, HH:mm:ss", { locale: ru });
  } catch {
    return "—";
  }
};

const getActionBadge = (action: AuditAction) => {
  const map: Record<AuditAction, { label: string; color: string }> = {
    CREATE: { label: "СОЗДАНИЕ", color: "bg-green-100 text-green-700" },
    UPDATE: { label: "ИЗМЕНЕНИЕ", color: "bg-blue-100 text-blue-700" },
    DELETE: { label: "УДАЛЕНИЕ", color: "bg-red-100 text-red-700" },
    STATUS_CHANGE: {
      label: "СМЕНА СТАТУСА",
      color: "bg-orange-100 text-orange-700",
    },
    LOGIN: { label: "АВТОРИЗАЦИЯ", color: "bg-slate-100 text-slate-700" },
  };
  const { label, color } = map[action] || {
    label: action,
    color: "bg-slate-100 text-slate-700",
  };
  return (
    <Badge className={`${color} border-none shadow-none text-[10px]`}>
      {label}
    </Badge>
  );
};

export default function AuditPage() {
  const user = useAuthStore((state) => state.user);

  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const limit = 15;

  const [unmaskedEmails, setUnmaskedEmails] = useState<Record<string, boolean>>({});

  const toggleMask = (id: string) => {
    setUnmaskedEmails((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setIsFetching(true);
        const response = await AuditService.getAll(
          page,
          limit,
          debouncedSearch,
        );
        setLogs(response.data);
        setTotalPages(response.meta.totalPages || 1);
      } catch (error: any) {
        toast.error("Ошибка при загрузке журнала аудита");
      } finally {
        setIsLoading(false);
        setIsFetching(false);
      }
    };

    if (user?.role === "ADMIN") {
      fetchLogs();
    } else {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, user]);

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <ShieldAlert className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900">Доступ запрещен</h2>
        <p className="text-slate-500 mt-2">
          Просмотр журнала аудита доступен только Администраторам системы.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Журнал аудита
            </h2>
            <p className="text-sm text-slate-500">
              История действий пользователей в системе (Security Log).
            </p>
          </div>
          {isFetching && !isLoading && (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            placeholder="Поиск по ФИО, Email или задаче..."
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
        ) : logs.length === 0 ? (
          <div className="flex flex-col justify-center items-center p-12 text-slate-500">
            <History className="h-12 w-12 mb-4 text-slate-300" />
            <p className="text-lg font-medium">Журнал пуст</p>
            <p className="text-sm">
              В системе пока не найдено действий по вашему запросу.
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Дата и Время</TableHead>
                  <TableHead>Пользователь</TableHead>
                  <TableHead>Событие</TableHead>
                  <TableHead>Раздел (Сущность)</TableHead>
                  <TableHead>Детали</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const isVisible = !!unmaskedEmails[log.id];
                  return (
                    <TableRow
                      key={log.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <TableCell className="whitespace-nowrap text-sm text-slate-600 font-mono">
                        {formatDate(log.changedAt)}
                      </TableCell>

                      <TableCell>
                        <div className="font-medium text-slate-900 text-sm">
                          {log.changedBy?.fullName || "Система"}
                        </div>
                        {log.changedBy?.email ? (
                          <div className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 mt-0.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5">
                              {formatMaskedEmail(log.changedBy.email, isVisible)}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleMask(log.id)}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                              title={isVisible ? "Скрыть email" : "Показать email"}
                            >
                              {isVisible ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500">—</div>
                        )}
                      </TableCell>

                      <TableCell>
                        {log.action ? (
                          getActionBadge(log.action as AuditAction)
                        ) : log.newStatus ? (
                          <Badge className="bg-blue-100 text-blue-700 shadow-none border-none">
                            СТАТУС: {log.newStatus}
                          </Badge>
                        ) : (
                          <Badge variant="outline">ОБНОВЛЕНИЕ</Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-sm font-medium text-slate-700">
                        Задачи ТО (TaskLog)
                      </TableCell>

                      <TableCell className="text-sm text-slate-600 max-w-xs">
                        {log.task ? (
                          <span>
                            Регламент: <b>{log.task.plan.name}</b> <br />
                            ТС:{" "}
                            <span className="font-mono text-xs">
                              {log.task.plan.vehicle.licensePlate}
                            </span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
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
    </div>
  );
}