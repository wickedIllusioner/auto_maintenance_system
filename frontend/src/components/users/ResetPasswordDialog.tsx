'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { UserService } from '@/services/user.service';
import { IUser } from '@/types/user.interface';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Props {
  user: IUser | null;
  onClose: () => void;
}

export function ResetPasswordDialog({ user, onClose }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (newPassword.length < 8) return toast.error('Минимум 8 символов');

    try {
      setIsLoading(true);
      await UserService.resetPassword(user.id, newPassword);
      toast.success('Пароль успешно сброшен!');
      setNewPassword('');
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Ошибка сброса пароля');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Сброс пароля</DialogTitle>
          <DialogDescription>Установка нового пароля для {user?.email}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="mt-4">
          <div className="flex flex-col space-y-1.5 mb-6">
            <label className="text-sm font-medium text-slate-700">Новый пароль</label>
            <Input 
              type="password" 
              placeholder="********" 
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required 
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? 'Сохранение...' : 'Сбросить'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}