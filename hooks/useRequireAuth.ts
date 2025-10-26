/**
 * Hook to require authentication
 * Redirects to login if not authenticated
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/client';

/**
 * Require authentication hook
 * @param redirectTo - Where to redirect if not authenticated (default: '/')
 */
export function useRequireAuth(redirectTo: string = '/') {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (!isPending && !session) {
      router.push(redirectTo);
    }
  }, [session, isPending, router, redirectTo]);

  return {
    user: session?.user,
    session: session,
    isLoading: isPending,
  };
}
