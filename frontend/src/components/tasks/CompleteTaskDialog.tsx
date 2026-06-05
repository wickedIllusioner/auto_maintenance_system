'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

import { TaskService } from '@/services/task.service';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea'; // Многострочное поле ввода

const completeSchema = z.object({
  totalCost: z.string().min(1, 'Укажите итоговую стоимость'),
  notes: z.string().optional(),
});

type CompleteFormValues = z.infer<typeof completeSchema>;

interface CompleteTaskDialogProps {
  taskId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function CompleteTaskDialog({ taskId, onClose, onSuccess }: CompleteTaskDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CompleteFormValues>({
    resolver: zodResolver(completeSchema),
  });

  // Очищаем форму при закрытии
  useEffect(() => {
    if (!taskId) reset();
  }, [taskId, reset]);

  const onSubmit = async (values: CompleteFormValues) => {
    if (!taskId) return;

    try {
      setIsLoading(true);
      await TaskService.complete(taskId, {
        totalCost: Number(values.totalCost),
        notes: values.notes,
      });
      
      toast.success('Задача завершена. Заказ-наряд оформлен!');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при завершении задачи');
    } finally {
      setIsLoading(false);
    }
  };

  const FormGroup = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <div className="flex flex-col space-y-1.5 mb-4">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );

  return (
    <Dialog open={!!taskId} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Завершение технического обслуживания</DialogTitle>
          <DialogDescription>
            Укажите итоговую стоимость работ и запчастей для формирования заказ-наряда.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
          <FormGroup label="Итоговая стоимость (руб) *" error={errors.totalCost?.message}>
            <Input type="number" placeholder="Например: 5500" {...register('totalCost')} />
          </FormGroup>

          <FormGroup label="Заметки механика (необязательно)" error={errors.notes?.message}>
            <Textarea 
              placeholder="Износ колодок 40%, требуется замена на следующем ТО..." 
              className="resize-none h-24"
              {...register('notes')} 
            />
          </FormGroup>

          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Оформление...' : 'Завершить ТО'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}