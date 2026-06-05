'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

import { UserService } from '@/services/user.service';
import { Role } from '@/types/user.interface';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const createUserSchema = z.object({
  fullName: z.string().min(5, 'Введите ФИО (минимум 5 символов)'),
  email: z.string().email('Некорректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
  role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR', 'DRIVER']),
});

type CreateUserValues = z.infer<typeof createUserSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateUserDialog({ isOpen, onClose, onSuccess }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { role: 'DRIVER' }
  });

  const onSubmit = async (values: CreateUserValues) => {
    try {
      setIsLoading(true);
      await UserService.create(values);
      toast.success('Сотрудник успешно создан!');
      reset();
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка при создании');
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
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader><DialogTitle>Новый сотрудник</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
          <FormGroup label="ФИО *" error={errors.fullName?.message}>
            <Input placeholder="Иванов Иван" {...register('fullName')} />
          </FormGroup>
          <FormGroup label="Email *" error={errors.email?.message}>
            <Input placeholder="user@fleet.com" {...register('email')} />
          </FormGroup>
          <FormGroup label="Временный пароль *" error={errors.password?.message}>
            <Input type="password" placeholder="********" {...register('password')} />
          </FormGroup>
          <FormGroup label="Роль *" error={errors.role?.message}>
            <select {...register('role')} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="DRIVER">Водитель</option>
              <option value="OPERATOR">Механик (Оператор)</option>
              <option value="MANAGER">Менеджер</option>
              <option value="ADMIN">Администратор</option>
            </select>
          </FormGroup>
          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? 'Создание...' : 'Создать'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}