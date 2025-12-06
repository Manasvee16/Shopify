// Multi-tenant helper utilities
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'your-secret-key');

export interface DecodedToken {
  userId: string;
  tenantId: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Extract tenant context from request
 */
export async function getTenantContext() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return null;
    }

    const verified = await jwtVerify(token, secret);
    return verified.payload as DecodedToken;
  } catch (error) {
    console.error('Error getting tenant context:', error);
    return null;
  }
}

/**
 * Verify tenant access for a given tenant ID
 */
export async function verifyTenantAccess(tenantId: string): Promise<boolean> {
  const context = await getTenantContext();
  return context?.tenantId === tenantId;
}

/**
 * Get tenant ID from context
 */
export async function getTenantId(): Promise<string | null> {
  const context = await getTenantContext();
  return context?.tenantId || null;
}
