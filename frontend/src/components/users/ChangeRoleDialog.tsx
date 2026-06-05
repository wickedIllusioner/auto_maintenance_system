'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { UserService } from '@/services/user.service';
import { IUser, Role } from '@/types/user.interface';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface Props {
  user: IUser | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function ChangeRoleDialog({ user, onClose, onSuccess }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>('DRIVER');

  useEffect(() => {
    if (user) setSelectedRole(user.role);
  }, [user]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setIsLoading(true);
      await UserService.changeRole(user.id, selectedRole);
      toast.success('Роль успешно изменена!');
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка смены роли');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader><DialogTitle>Изменение роли: {user?.fullName}</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} className="mt-4">
          <div className="flex flex-col space-y-1.5 mb-6">
            <label className="text-sm font-medium text-slate-700">Новая роль</label>
            <select 
              value={selectedRole} 
              onChange={(e) => setSelectedRole(e.target.value as Role)}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="DRIVER">Водитель</option>
              <option value="OPERATOR">Механик (Оператор)</option>
              <option value="MANAGER">Менеджер</option>
              <option value="ADMIN">Администратор</option>
            </select>
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? 'Сохранение...' : 'Сохранить'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}