'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Users, Loader2, MoreHorizontal, ShieldCheck, KeyRound, Trash2, CheckCircle } from 'lucide-react';

import { UserService } from '@/services/user.service';
import { IUser } from '@/types/user.interface';

import { CreateUserDialog } from '@/components/users/CreateUserDialog';
import { ChangeRoleDialog } from '@/components/users/ChangeRoleDialog';
import { ResetPasswordDialog } from '@/components/users/ResetPasswordDialog';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const getRoleBadge = (role: string) => {
  const map: Record<string, { label: string; color: string }> = {
    ADMIN: { label: 'Администратор', color: 'bg-purple-100 text-purple-700' },
    MANAGER: { label: 'Менеджер', color: 'bg-blue-100 text-blue-700' },
    OPERATOR: { label: 'Механик', color: 'bg-orange-100 text-orange-700' },
    DRIVER: { label: 'Водитель', color: 'bg-slate-100 text-slate-700' },
  };
  const { label, color } = map[role] || map.DRIVER;
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function UsersPage() {
  const [users, setUsers] = useState<IUser[]>([]);
  const [pendingUsers, setPendingUsers] = useState<IUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Состояния для модальных окон
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [roleModalUser, setRoleModalUser] = useState<IUser | null>(null);
  const [passwordModalUser, setPasswordModalUser] = useState<IUser | null>(null);

  const fetchAllData = async () => {
    try {
      setIsLoading(true);
      const [allUsers, pending] = await Promise.all([
        UserService.getAll(),
        UserService.getPending(),
      ]);
      setUsers(allUsers);
      setPendingUsers(pending);
    } catch (error: any) {
      toast.error('Ошибка при загрузке пользователей');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleApprove = async (id: string) => {
    try {
      await UserService.approve(id);
      toast.success('Пользователь подтвержден');
      fetchAllData();
    } catch (error) { toast.error('Ошибка при подтверждении'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Удалить пользователя? Это действие необратимо.')) return;
    try {
      await UserService.delete(id);
      toast.success('Пользователь удален');
      fetchAllData();
    } catch (error) { toast.error('Ошибка при удалении'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Сотрудники</h2>
          <p className="text-sm text-slate-500">Управление доступами и ролями персонала.</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Добавить сотрудника
        </Button>
      </div>

      <Tabs defaultValue="active" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="active">Активные ({users.length})</TabsTrigger>
          <TabsTrigger value="pending">Заявки ({pendingUsers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="border rounded-md bg-white">
          {isLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin text-blue-600" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>ФИО</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Роль</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-slate-900">{user.fullName}</TableCell>
                    <TableCell className="text-slate-600">{user.email}</TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="cursor-pointer" onClick={() => setRoleModalUser(user)}>
                            <ShieldCheck className="mr-2 h-4 w-4" /> Сменить роль
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer" onClick={() => setPasswordModalUser(user)}>
                            <KeyRound className="mr-2 h-4 w-4" /> Сбросить пароль
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600 cursor-pointer" onClick={() => handleDelete(user.id)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Удалить
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="pending" className="border rounded-md bg-white">
          {pendingUsers.length === 0 ? (
            <div className="flex flex-col justify-center items-center p-12 text-slate-500">
              <Users className="h-12 w-12 mb-4 text-slate-300" />
              <p className="text-lg font-medium">Нет новых заявок</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>ФИО</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-slate-900">{user.fullName}</TableCell>
                    <TableCell className="text-slate-600">{user.email}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" className="bg-green-600 hover:bg-green-700 mr-2" onClick={() => handleApprove(user.id)}>
                        <CheckCircle className="mr-2 h-4 w-4" /> Одобрить
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(user.id)}>Отклонить</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>

      {/* Рендер модальных окон */}
      <CreateUserDialog isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onSuccess={fetchAllData} />
      <ChangeRoleDialog user={roleModalUser} onClose={() => setRoleModalUser(null)} onSuccess={fetchAllData} />
      <ResetPasswordDialog user={passwordModalUser} onClose={() => setPasswordModalUser(null)} />
    </div>
  );
}