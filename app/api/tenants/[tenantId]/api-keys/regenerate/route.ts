// app/api/tenants/[tenantId]/api-keys/regenerate/route.ts - API key regeneration endpoint

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';
import { generateApiKey, maskApiKey, hashApiKey } from '@/lib/api-key';

/**
 * POST /api/tenants/:tenantId/api-keys/regenerate
 * 
 * Regenerates the API key for a tenant. The old key is immediately invalidated.
 * This is useful for:
 * - Rotating keys periodically for security
 * - Responding to compromised keys
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session (must own tenant)
 * - API key-based: x-tenant-api-key header (current key must be valid)
 * 
 * Returns: { success, tenantId, apiKey (masked), message }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    const { tenantId } = params;

    // Authenticate tenant request
    const authResult = await authenticateTenantRequest(req, tenantId);
    if (!authResult.valid) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: authResult.statusCode || 401 }
      );
    }

    console.log(`[API-KEYS] Regenerating API key for tenant: ${tenantId}`);

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true, apiKey: true },
    });

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      );
    }

    // Generate new API key
    const newApiKey = generateApiKey();
    const hashedKey = hashApiKey(newApiKey);

    // Update tenant with new API key
    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: { apiKey: newApiKey },
      select: { id: true, name: true },
    });

    console.log(`[API-KEYS] API key regenerated for tenant: ${tenantId}, old key hash: ${hashApiKey(tenant.apiKey!)}`);

    return NextResponse.json(
      {
        success: true,
        tenantId: updated.id,
        apiKey: maskApiKey(newApiKey),
        message: 'API key regenerated successfully. Save your new API key securely. The old key is no longer valid.',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API-KEYS] Regeneration error:', error);

    return NextResponse.json(
      { error: 'Failed to regenerate API key' },
      { status: 500 }
    );
  }
}
