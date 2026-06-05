'use client';

import { AuthProvider } from '@/components/providers/AuthProvider';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // Если в будущем добавишь React Query или Тему (NextThemes),
    // их провайдеры тоже нужно будет вкладывать сюда.
    <AuthProvider>
      {children}
    </AuthProvider>
  );
}