// lib/middleware/tenant-auth.ts - Tenant authentication middleware

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { auth } from '@/auth.config';
import { prisma } from '@/lib/prisma';

/**
 * Tenant auth result
 */
export interface TenantAuthResult {
  valid: boolean;
  tenantId?: string;
  error?: string;
  statusCode?: number;
}

/**
 * Authenticate request by checking:
 * 1. User session via NextAuth
 * 2. User belongs to the tenant specified in route params
 * 
 * Supports dual auth:
 * - Option A: NextAuth session (user/password)
 * - Option B: x-tenant-api-key header (backend-to-backend)
 */
export async function authenticateTenantRequest(
  req: NextRequest,
  tenantId: string
): Promise<TenantAuthResult> {
  try {
    // 1. Try session-based auth first
    const session = await getServerSession(auth);

    if (session?.user?.id) {
      // Verify user belongs to this tenant
      const userTenant = await prisma.user.findFirst({
        where: {
          id: session.user.id,
          tenants: {
            some: {
              id: tenantId,
            },
          },
        },
      });

      if (userTenant) {
        return { valid: true, tenantId };
      }

      // User exists but not associated with this tenant
      return {
        valid: false,
        error: 'User does not have access to this tenant',
        statusCode: 403,
      };
    }

    // 2. Try API key auth (backend-to-backend)
    const apiKey = req.headers.get('x-tenant-api-key');

    if (apiKey) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
      });

      if (!tenant) {
        return {
          valid: false,
          error: 'Tenant not found',
          statusCode: 404,
        };
      }

      if (tenant.apiKey !== apiKey) {
        return {
          valid: false,
          error: 'Invalid API key',
          statusCode: 401,
        };
      }

      return { valid: true, tenantId };
    }

    // 3. No valid auth method found
    return {
      valid: false,
      error: 'Unauthorized - No valid session or API key',
      statusCode: 401,
    };
  } catch (error) {
    console.error('Tenant auth error:', error);
    return {
      valid: false,
      error: 'Authentication failed',
      statusCode: 500,
    };
  }
}

/**
 * Middleware wrapper for GET endpoints
 */
export async function withTenantAuth(
  handler: (
    req: NextRequest,
    { params }: { params: { tenantId: string } }
  ) => Promise<NextResponse>,
  params: { tenantId: string }
) {
  return async (req: NextRequest) => {
    const auth = await authenticateTenantRequest(req, params.tenantId);

    if (!auth.valid) {
      return NextResponse.json(
        { error: auth.error || 'Unauthorized' },
        { status: auth.statusCode || 401 }
      );
    }

    return handler(req, { params });
  };
}
