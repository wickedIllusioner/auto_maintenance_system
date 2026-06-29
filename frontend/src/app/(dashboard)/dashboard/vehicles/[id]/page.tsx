"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  FileText,
  Loader2,
  Settings,
  User,
} from "lucide-react";

import { VehicleService } from "@/services/vehicle.service";
import { IVehicle } from "@/types/vehicle.interface";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface IVehicleDetails extends IVehicle {
  tasks?: {
    id: string;
    status: string;
    completedAt: string;
    plan: { name: string };
    workOrder: { number: string; totalCost: number; notes: string } | null;
  }[];
}

const formatDate = (dateString: string | Date | undefined) => {
  if (!dateString) return "—";
  try {
    return format(new Date(dateString), "dd MMM yyyy, HH:mm", { locale: ru });
  } catch {
    return "—";
  }
};

export default function VehicleDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [vehicle, setVehicle] = useState<IVehicleDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchVehicleDetails = async () => {
      try {
        const data = await VehicleService.getById(id);
        setVehicle(data as IVehicleDetails);
      } catch (error: any) {
        toast.error("Ошибка при загрузке сведений о транспортном средстве");
        router.push("/dashboard/vehicles");
      } finally {
        setIsLoading(false);
      }
    };

    fetchVehicleDetails();
  }, [id, router]);

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!vehicle) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push("/dashboard/vehicles")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {vehicle.brand} {vehicle.model}
          </h2>
          <p className="text-sm text-slate-500">
            Подробные сведения о транспортном средстве
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <Car className="h-5 w-5 text-blue-600" /> Основные данные
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-y-4 text-sm">
              <div className="text-slate-500">Марка и Модель</div>
              <div className="font-medium text-slate-900">
                {vehicle.brand} {vehicle.model}
              </div>

              <div className="text-slate-500">Государственный номер</div>
              <div>
                <Badge
                  variant="outline"
                  className="font-mono text-sm bg-slate-100"
                >
                  {vehicle.licensePlate}
                </Badge>
              </div>

              <div className="text-slate-500">VIN-номер</div>
              <div className="font-mono text-slate-700">{vehicle.vin}</div>

              <div className="text-slate-500">Год выпуска</div>
              <div className="font-medium text-slate-900">{vehicle.year}</div>

              <div className="text-slate-500">Текущий пробег</div>
              <div className="font-medium text-slate-900">
                {vehicle.currentMileage?.toLocaleString() || 0} км
              </div>

              <div className="text-slate-500">Статус в системе</div>
              <div>
                {vehicle.isActive ? (
                  <Badge className="bg-green-100 text-green-700 border-none shadow-none">
                    Активен
                  </Badge>
                ) : (
                  <Badge className="bg-red-100 text-red-700 border-none shadow-none">
                    Списан
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm h-fit">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" /> Прикрепленный водитель
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {vehicle.owner ? (
              <div className="space-y-2">
                <div className="font-medium text-slate-900 text-lg">
                  {vehicle.owner.fullName}
                </div>
                <div className="text-sm text-slate-500">
                  {vehicle.owner.email}
                </div>
              </div>
            ) : (
              <div className="text-slate-500 flex items-center gap-2 py-4">
                <User className="h-5 w-5 opacity-50" />
                Водитель не прикреплен
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="bg-slate-50/50 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="h-5 w-5 text-slate-600" /> История технического
            обслуживания
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!vehicle.tasks || vehicle.tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-slate-500">
              <FileText className="h-10 w-10 mb-3 text-slate-300" />
              <p className="font-medium">История ТО пуста</p>
              <p className="text-sm text-center max-w-sm mt-1">
                Для данного транспортного средства еще не зафиксировано
                выполненных задач по техническому обслуживанию.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead>Дата завершения</TableHead>
                  <TableHead>Выполненные работы</TableHead>
                  <TableHead>Заказ-наряд</TableHead>
                  <TableHead className="text-right">Стоимость</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicle.tasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell className="text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        {formatDate(task.completedAt)}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-slate-900">
                      {task.plan?.name || "Неизвестный регламент"}
                      {task.workOrder?.notes && (
                        <p className="text-xs text-slate-500 font-normal mt-1 line-clamp-1">
                          {task.workOrder.notes}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {task.workOrder ? (
                        <Badge
                          variant="outline"
                          className="font-mono text-xs bg-slate-50"
                        >
                          {task.workOrder.number}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium text-slate-900">
                      {task.workOrder
                        ? `${task.workOrder.totalCost.toLocaleString()} ₽`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
