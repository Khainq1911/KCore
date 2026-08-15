'use client';

import { useAuth } from '../provider/AuthProvider';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !token && pathname !== '/') {
      router.push('/');
    }
  }, [token, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0e17]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#a286ff]"></div>
      </div>
    );
  }

  // If not loading and no token, the useEffect will redirect.
  // We return null here to avoid flashing protected content.
  if (!token) {
    return null;
  }

  return <>{children}</>;
}
