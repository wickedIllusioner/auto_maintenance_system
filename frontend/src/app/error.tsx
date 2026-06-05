'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global Error Boundary caught:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-900 p-4">
      <AlertTriangle className="h-24 w-24 text-red-400 mb-6" />
      <h1 className="text-4xl font-bold tracking-tight mb-2">Что-то пошло не так</h1>
      <h2 className="text-lg font-medium text-slate-600 mb-2">
        Критическая ошибка на стороне клиента
      </h2>
      <p className="text-slate-500 mb-8 text-center max-w-md">
        Мы уже зафиксировали эту проблему. Вы можете попробовать перезагрузить компонент или вернуться на главную страницу.
      </p>
      <div className="flex gap-4">
        <Button variant="outline" size="lg" onClick={() => reset()}>
          Попробовать снова
        </Button>
        <Link href="/dashboard">
          <Button size="lg">На главную</Button>
        </Link>
      </div>
    </div>
  );
}