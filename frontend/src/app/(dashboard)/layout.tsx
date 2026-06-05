import { Sidebar } from '@/components/layouts/Sidebar';
import { Header } from '@/components/layouts/Header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      {/* Боковая панель */}
      <Sidebar />

      {/* Основной контент */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Шапка */}
        <Header />
        
        {/* Динамическое содержимое страниц (таблицы, графики и т.д.) */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}