// lib/hooks/useSession.ts - Client-side session hook
'use client';

import { useSession as useNextAuthSession } from 'next-auth/react';
import type { ExtendedSession } from '@/lib/session';

/**
 * Hook to access current session on client side
 */
export function useSession() {
  const session = useNextAuthSession();
  return session as {
    data: ExtendedSession | null;
    status: 'loading' | 'authenticated' | 'unauthenticated';
    update: any;
  };
}

/**
 * Hook to get current user's tenant ID
 */
export function useTenantId() {
  const { data: session } = useSession();
  return session?.user?.tenantId || null;
}

/**
 * Hook to get current user
 */
export function useCurrentUser() {
  const { data: session } = useSession();
  return session?.user || null;
}
