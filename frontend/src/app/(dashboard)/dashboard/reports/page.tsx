"use client";

import { useState, useEffect } from "react";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";
import { ru } from "date-fns/locale";
import {
  Calendar as CalendarIcon,
  Loader2,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { ReportService } from "@/services/report.service";
import {
  ICompletedTasksReport,
  IProblematicVehicle,
} from "@/types/report.interface";
import { useAuthStore } from "@/hooks/auth/useAuthStore";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ReportsPage() {
  const user = useAuthStore((state) => state.user);

  // По умолчанию берем последние 30 дней
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const [isLoading, setIsLoading] = useState(false);
  const [completedReport, setCompletedReport] =
    useState<ICompletedTasksReport | null>(null);
  const [problematicVehicles, setProblematicVehicles] = useState<
    IProblematicVehicle[]
  >([]);

  // Функция загрузки данных при изменении дат
  const fetchReports = async () => {
    // Если дата не выбрана полностью, не делаем запрос
    if (!date?.from || !date?.to) return;

    setIsLoading(true);

    // Форматируем даты в YYYY-MM-DD для бэкенда
    const startStr = format(date.from, "yyyy-MM-dd");
    const endStr = format(date.to, "yyyy-MM-dd");

    try {
      const [completedData, problematicData] = await Promise.all([
        ReportService.getCompletedTasks(startStr, endStr),
        ReportService.getProblematicVehicles(startStr, endStr),
      ]);

      setCompletedReport(completedData);
      setProblematicVehicles(problematicData);
    } catch (error) {
      toast.error("Ошибка при загрузке аналитики");
    } finally {
      setIsLoading(false);
    }
  };

  // Перезапрашиваем данные каждый раз, когда меняется date
  useEffect(() => {
    fetchReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  if (!user || !["ADMIN", "MANAGER"].includes(user.role)) {
    return (
      <div className="p-12 text-center text-slate-500">
        Доступ запрещен. Требуются права Менеджера или Администратора.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Аналитика и Отчеты
          </h2>
          <p className="text-sm text-slate-500">
            Показатели эффективности обслуживания автопарка.
          </p>
        </div>

        {/* Компонент выбора диапазона дат */}
        <div className="grid gap-2">
          <Popover>
          {/* @ts-ignore */}
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-[300px] justify-start text-left font-normal bg-white",
                  !date && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, "d MMMM yyyy", { locale: ru })} -{" "}
                      {format(date.to, "d MMMM yyyy", { locale: ru })}
                    </>
                  ) : (
                    format(date.from, "d MMMM yyyy", { locale: ru })
                  )
                ) : (
                  <span>Выберите период</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-auto p-0 flex items-stretch"
              align="end"
            >
              {/* Панель быстрых пресетов */}
              <div className="flex flex-col border-r border-slate-200 p-2 space-y-1 min-w-[160px]">
                <Button
                  variant="ghost"
                  className="justify-start font-normal"
                  onClick={() =>
                    setDate({ from: subDays(new Date(), 7), to: new Date() })
                  }
                >
                  За последние 7 дней
                </Button>
                <Button
                  variant="ghost"
                  className="justify-start font-normal"
                  onClick={() =>
                    setDate({ from: subDays(new Date(), 30), to: new Date() })
                  }
                >
                  За последние 30 дней
                </Button>
                <Button
                  variant="ghost"
                  className="justify-start font-normal"
                  onClick={() =>
                    setDate({ from: startOfMonth(new Date()), to: new Date() })
                  }
                >
                  С начала месяца
                </Button>
              </div>

              {/* Сам календарь */}
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
                locale={ru}
                disabled={{ after: new Date() }}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64 border rounded-md bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Карточка: Выполненные задачи */}
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Выполнено ТО
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-slate-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {completedReport?.completedTasks || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1">За выбранный период</p>
            </CardContent>
          </Card>

          {/* 2. Карточка: Топ проблемных */}
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Машин с просрочками
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {problematicVehicles.filter((v) => v.overdueCount > 0).length}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Требуют внимания механика
              </p>
            </CardContent>
          </Card>

          {/* 3. График: Топ проблемных автомобилей */}
          <Card className="col-span-1 md:col-span-2 lg:col-span-3 shadow-sm">
            <CardHeader>
              <CardTitle>Самые проблемные автомобили</CardTitle>
              <CardDescription>
                Количество просроченных задач по конкретным ТС (из тех, где
                просрочек {">"} 0).
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-0">
              <div className="h-[350px] w-full">
                {problematicVehicles.filter((v) => v.overdueCount > 0)
                  .length === 0 ? (
                  <div className="flex h-full w-full items-center justify-center text-slate-500 text-sm">
                    Просроченных задач в этом периоде не найдено 🎉
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={problematicVehicles.filter(
                        (v) => v.overdueCount > 0,
                      )}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />
                      <XAxis
                        dataKey="licensePlate"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        allowDecimals={false} // Чтобы не было дробных просрочек на оси Y
                      />
                      <Tooltip
                        cursor={{ fill: "#f1f5f9" }}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                      />
                      <Bar
                        dataKey="overdueCount"
                        name="Количество просрочек"
                        fill="#ef4444"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={50}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
