'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { toast } from 'sonner';
import { ShieldAlert, Loader2, History } from 'lucide-react';

import { AuditService } from '@/services/audit.service';
import { IAuditLog, AuditAction } from '@/types/audit.interface';
import { useAuthStore } from '@/hooks/auth/useAuthStore';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Безопасная функция для форматирования даты
const formatDate = (dateString: string | Date | undefined) => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return '—';
    }
    return format(date, 'dd MMM yyyy, HH:mm:ss', { locale: ru });
  } catch {
    return '—';
  }
};

const getActionBadge = (action: AuditAction) => {
  const map: Record<AuditAction, { label: string; color: string }> = {
    CREATE: { label: 'СОЗДАНИЕ', color: 'bg-green-100 text-green-700' },
    UPDATE: { label: 'ИЗМЕНЕНИЕ', color: 'bg-blue-100 text-blue-700' },
    DELETE: { label: 'УДАЛЕНИЕ', color: 'bg-red-100 text-red-700' },
    STATUS_CHANGE: { label: 'СМЕНА СТАТУСА', color: 'bg-orange-100 text-orange-700' },
    LOGIN: { label: 'АВТОРИЗАЦИЯ', color: 'bg-slate-100 text-slate-700' },
  };
  const { label, color } = map[action] || { label: action, color: 'bg-slate-100 text-slate-700' };
  return <Badge className={`${color} border-none shadow-none text-[10px]`}>{label}</Badge>;
};

const translateEntity = (entity: string) => {
  const dict: Record<string, string> = {
    Vehicle: 'Автопарк',
    User: 'Сотрудники',
    MaintenancePlan: 'Регламенты',
    Task: 'Задачи ТО',
    Auth: 'Система',
  };
  return dict[entity] || entity;
};

export default function AuditPage() {
  const user = useAuthStore((state) => state.user);
  
  const [logs, setLogs] = useState<IAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setIsLoading(true);
        const data = await AuditService.getAll();
        setLogs(data);
      } catch (error: any) {
        toast.error('Ошибка при загрузке журнала аудита');
      } finally {
        setIsLoading(false);
      }
    };

    // Загружаем данные только если юзер - Админ
    if (user?.role === 'ADMIN') {
      fetchLogs();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  // Защита роута на уровне компонента
  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <ShieldAlert className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900">Доступ запрещен</h2>
        <p className="text-slate-500 mt-2">Просмотр журнала аудита доступен только Администраторам системы.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Журнал аудита</h2>
          <p className="text-sm text-slate-500">История действий пользователей в системе (Security Log).</p>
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
            <p className="text-sm">В системе пока не зафиксировано никаких действий.</p>
          </div>
        ) : (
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
              {logs.map((log) => (
                <TableRow key={log.id} className="hover:bg-slate-50 transition-colors">
                  <TableCell className="whitespace-nowrap text-sm text-slate-600 font-mono">
                    {formatDate(log.changedAt)} 
                  </TableCell>
                  
                  <TableCell>
                    <div className="font-medium text-slate-900 text-sm">
                      {log.changedBy?.fullName || 'Система'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {log.changedBy?.email || '—'}
                    </div>
                  </TableCell>
                  
                  {/* Если в БД нет поля action, выведем статус. Если есть newStatus - покажем его */}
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
                        ТС: <span className="font-mono text-xs">{log.task.plan.vehicle.licensePlate}</span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}