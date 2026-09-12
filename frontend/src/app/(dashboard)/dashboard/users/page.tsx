"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Users,
  Loader2,
  MoreHorizontal,
  ShieldCheck,
  KeyRound,
  Trash2,
  CheckCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react";

import { UserService } from "@/services/user.service";
import { IUser } from "@/types/user.interface";
import { formatMaskedEmail } from "@/utils/mask.util";

import { CreateUserDialog } from "@/components/users/CreateUserDialog";
import { ChangeRoleDialog } from "@/components/users/ChangeRoleDialog";
import { ResetPasswordDialog } from "@/components/users/ResetPasswordDialog";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const getRoleBadge = (role: string) => {
  const map: Record<string, { label: string; color: string }> = {
    ADMIN: { label: "Администратор", color: "bg-purple-100 text-purple-700" },
    MANAGER: { label: "Менеджер", color: "bg-blue-100 text-blue-700" },
    OPERATOR: { label: "Механик", color: "bg-orange-100 text-orange-700" },
    DRIVER: { label: "Водитель", color: "bg-slate-100 text-slate-700" },
  };
  const { label, color } = map[role] || map.DRIVER;
  return <Badge className={`${color} border-none shadow-none`}>{label}</Badge>;
};

export default function UsersPage() {
  const [users, setUsers] = useState<IUser[]>([]);
  const [pendingUsers, setPendingUsers] = useState<IUser[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [roleModalUser, setRoleModalUser] = useState<IUser | null>(null);
  const [passwordModalUser, setPasswordModalUser] = useState<IUser | null>(
    null,
  );

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const limit = 10;

  // Состояние отображения скрытых email адресов по 152-ФЗ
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

  const fetchActiveUsers = async () => {
    try {
      setIsFetching(true);
      const response = await UserService.getAll(
        page,
        limit,
        debouncedSearch,
        roleFilter,
      );
      setUsers(response.data);
      setTotalPages(response.meta.totalPages || 1);
    } catch (error: any) {
      toast.error("Ошибка при загрузке активных пользователей");
    } finally {
      setIsFetching(false);
      setIsLoading(false);
    }
  };

  const fetchPendingUsers = async () => {
    try {
      const pending = await UserService.getPending();
      setPendingUsers(pending);
    } catch (error: any) {
      toast.error("Ошибка при загрузке заявок");
    }
  };

  const fetchAllData = () => {
    fetchActiveUsers();
    fetchPendingUsers();
  };

  useEffect(() => {
    fetchActiveUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await UserService.approve(id);
      toast.success("Пользователь подтвержден");
      fetchAllData();
    } catch (error) {
      toast.error("Ошибка при подтверждении");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Удалить пользователя? Это действие необратимо."))
      return;
    try {
      await UserService.delete(id);
      toast.success("Пользователь удален");
      fetchAllData();
    } catch (error) {
      toast.error("Ошибка при удалении");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Сотрудники
            </h2>
            <p className="text-sm text-slate-500">
              Управление доступами и ролями персонала.
            </p>
          </div>
          {isFetching && !isLoading && (
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          )}
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Добавить сотрудника
        </Button>
      </div>


      <Tabs defaultValue="active" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="active">Активные</TabsTrigger>
          <TabsTrigger value="pending">
            Заявки ({pendingUsers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                placeholder="Поиск по ФИО или Email..."
                className="pl-9 bg-white"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="flex h-10 w-full sm:w-48 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
            >
              <option value="ALL">Все роли</option>
              <option value="ADMIN">Администратор</option>
              <option value="MANAGER">Менеджер</option>
              <option value="OPERATOR">Механик</option>
              <option value="DRIVER">Водитель</option>
            </select>
          </div>

          <div className="border rounded-md bg-white">
            {isLoading ? (
              <div className="flex justify-center p-12">
                <Loader2 className="animate-spin text-blue-600" />
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col justify-center items-center p-12 text-slate-500">
                <Users className="h-12 w-12 mb-4 text-slate-300" />
                <p className="text-lg font-medium">Нет сотрудников</p>
                <p className="text-sm">По вашему запросу ничего не найдено.</p>
              </div>
            ) : (
              <>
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
                    {users.map((user) => {
                      const isVisible = !!unmaskedEmails[user.id];
                      return (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium text-slate-900">
                            {user.fullName}
                          </TableCell>
                          <TableCell className="text-slate-600">
                            <div className="inline-flex items-center gap-2 font-mono text-xs">
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                                {formatMaskedEmail(user.email, isVisible)}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleMask(user.id)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                                title={isVisible ? "Скрыть email" : "Показать email"}
                              >
                                {isVisible ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </TableCell>
                          <TableCell>{getRoleBadge(user.role)}</TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              {/* @ts-ignore */}
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="cursor-pointer"
                                  onClick={() => setRoleModalUser(user)}
                                >
                                  <ShieldCheck className="mr-2 h-4 w-4" /> Сменить
                                  роль
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="cursor-pointer"
                                  onClick={() => setPasswordModalUser(user)}
                                >
                                  <KeyRound className="mr-2 h-4 w-4" /> Сбросить
                                  пароль
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-red-600 cursor-pointer"
                                  onClick={() => handleDelete(user.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Удалить
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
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
                {pendingUsers.map((user) => {
                  const isVisible = !!unmaskedEmails[user.id];
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-slate-900">
                        {user.fullName}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        <div className="inline-flex items-center gap-2 font-mono text-xs">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800">
                            {formatMaskedEmail(user.email, isVisible)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleMask(user.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            title={isVisible ? "Скрыть email" : "Показать email"}
                          >
                            {isVisible ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 mr-2"
                          onClick={() => handleApprove(user.id)}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" /> Одобрить
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(user.id)}
                        >
                          Отклонить
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>

      <CreateUserDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchAllData}
      />
      <ChangeRoleDialog
        user={roleModalUser}
        onClose={() => setRoleModalUser(null)}
        onSuccess={fetchAllData}
      />
      <ResetPasswordDialog
        user={passwordModalUser}
        onClose={() => setPasswordModalUser(null)}
      />
    </div>
  );
}