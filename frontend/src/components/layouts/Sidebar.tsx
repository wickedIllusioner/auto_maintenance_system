"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/hooks/auth/useAuthStore";
import { navigationConfig } from "@/config/navigation.config";
import { cn } from "@/lib/utils";
import { LogOut, ShieldCheck, Loader2 } from "lucide-react";

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const logout = useAuthStore((state) => state.logout);

  if (isLoading) {
    return (
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col items-center justify-center hidden md:flex">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </aside>
    );
  }

  if (!user) return null;

  const filteredNav = navigationConfig.filter((item) =>
    item.roles.includes(user.role),
  );

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden md:flex">
      {/* Логотип */}
      <div className="h-16 flex items-center px-6 border-b border-slate-200">
        <ShieldCheck className="h-6 w-6 text-blue-600 mr-2" />
        <span className="font-bold text-lg text-slate-900">AutoFleet</span>
      </div>

      {/* Навигация */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {filteredNav.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <Icon
                className={cn(
                  "mr-3 h-5 w-5 flex-shrink-0",
                  isActive ? "text-blue-700" : "text-slate-400",
                )}
              />
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-3 py-2.5 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 hover:text-red-700 transition-colors cursor-pointer"
        >
          <LogOut className="mr-3 h-5 w-5 flex-shrink-0" />
          Выйти из системы
        </button>
      </div>
    </aside>
  );
}
