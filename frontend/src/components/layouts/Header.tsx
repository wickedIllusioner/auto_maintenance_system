'use client';

import { useAuthStore } from '@/hooks/auth/useAuthStore';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User as UserIcon, Settings, Loader2 } from 'lucide-react';

export function Header() {
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);

  if (isLoading) {
    return (
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div className="flex items-center">
          <h1 className="text-xl font-semibold text-slate-800">
            Рабочая область
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        </div>
      </header>
    );
  }

  if (!user) return null;

  const displayName = user.fullName || user.email || 'User';

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
      <div className="flex items-center">
        <h1 className="text-xl font-semibold text-slate-800">
          Рабочая область
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 outline-none border-none bg-transparent">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-900 leading-none mb-1">
                {displayName}
              </p>
              <p className="text-xs text-slate-500 leading-none">
                {user.role}
              </p>
            </div>
            <Avatar className="h-9 w-9 bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors">
              <AvatarFallback className="font-semibold">{initials}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          
        </DropdownMenu>
      </div>
    </header>
  );
}