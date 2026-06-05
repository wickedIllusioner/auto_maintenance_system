import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-900 p-4">
      <SearchX className="h-24 w-24 text-slate-300 mb-6" />
      <h1 className="text-6xl font-bold tracking-tight text-slate-900 mb-2">404</h1>
      <h2 className="text-2xl font-semibold mb-3">Страница не найдена</h2>
      <p className="text-slate-500 mb-8 text-center max-w-md">
        Возможно, она была удалена, переименована или вы ввели неверный адрес. 
        Пожалуйста, проверьте URL.
      </p>
      <Link href="/dashboard">
        <Button size="lg">Вернуться в рабочую область</Button>
      </Link>
    </div>
  );
}