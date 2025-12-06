// lib/session.ts - Session and tenant utilities
import { getServerSession } from 'next-auth';
import { authConfig } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { ValidationError } from '@/lib/errors';

export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  tenantId: string;
}

export interface ExtendedSession {
  user: SessionUser;
  expires: string;
}

/**
 * Get the current server session with type safety
 */
export async function getCurrentSession(): Promise<ExtendedSession | null> {
  const session = await getServerSession(authConfig);

  if (!session?.user) {
    return null;
  }

  return session as ExtendedSession;
}

/**
 * Get current user's ID from session
 */
export async function getCurrentUserId(): Promise<string | null> {
  const session = await getCurrentSession();
  return session?.user?.id || null;
}

/**
 * Get current user's default tenant ID from session
 */
export async function getCurrentTenantId(override?: string): Promise<string> {
  // Priority: explicit override > session tenantId
  if (override) {
    return override;
  }

  const session = await getCurrentSession();
  if (!session?.user?.tenantId) {
    throw new ValidationError('No tenant ID in session');
  }

  return session.user.tenantId;
}

/**
 * Get current tenant with validation
 * Ensures user has access to the requested tenant
 */
export async function getCurrentTenant(overrideTenantId?: string) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new ValidationError('Not authenticated');
  }

  const tenantId = overrideTenantId || session.user.tenantId;
  if (!tenantId) {
    throw new ValidationError('No tenant specified');
  }

  // Verify user has access to this tenant
  const userAccess = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { tenantId: true },
  });

  if (!userAccess || userAccess.tenantId !== tenantId) {
    throw new ValidationError('You do not have access to this tenant');
  }

  // Fetch and return the tenant
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
  });

  if (!tenant) {
    throw new ValidationError('Tenant not found');
  }

  return tenant;
}

/**
 * Get all tenants for the current user
 */
export async function getCurrentUserTenants() {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new ValidationError('Not authenticated');
  }

  return prisma.tenant.findMany({
    where: {
      users: {
        some: {
          id: session.user.id,
        },
      },
    },
    select: {
      id: true,
      name: true,
      shopifyShopDomain: true,
      createdAt: true,
    },
  });
}

/**
 * Validate user has access to tenant
 */
export async function validateTenantAccess(tenantId: string): Promise<boolean> {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return false;
  }

  const access = await prisma.user.findFirst({
    where: {
      id: session.user.id,
      tenantId: tenantId,
    },
  });

  return !!access;
}

/**
 * Get user with all tenant associations
 */
export async function getCurrentUserWithTenants() {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new ValidationError('Not authenticated');
  }

  return prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      tenant: true,
    },
  });
}
