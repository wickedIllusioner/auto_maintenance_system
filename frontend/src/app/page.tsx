'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/hooks/auth/useAuthStore';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.push('/login');
      return;
    }

    switch (user.role) {
      case 'ADMIN':
      case 'MANAGER':
        router.push('/dashboard/vehicles');
        break;
      case 'OPERATOR':
        router.push('/dashboard/tasks');
        break;
      case 'DRIVER':
        router.push('/dashboard/my-vehicle');
        break;
      default:
        router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return null;
}
