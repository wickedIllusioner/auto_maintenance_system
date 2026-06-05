'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/hooks/auth/useAuthStore';
import { Loader2 } from 'lucide-react';

export default function DashboardIndexPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    if (!isLoading && user) {
      switch (user.role) {
        case 'ADMIN':
        case 'MANAGER':
          router.replace('/dashboard/reports'); 
          break;
        case 'OPERATOR':
          router.replace('/dashboard/tasks');
          break;
        case 'DRIVER':
          router.replace('/dashboard/my-vehicle');
          break;
        default:
          router.replace('/login');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex h-[80vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
    </div>
  );
}