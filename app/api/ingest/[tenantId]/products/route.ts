// app/api/ingest/[tenantId]/products/route.ts - Product sync endpoint

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { syncProducts } from '@/lib/shopify/sync';

/**
 * POST /api/ingest/:tenantId/products
 * Sync products only
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session
 * - API key-based: x-tenant-api-key header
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

    console.log(`[INGEST] Product sync initiated for tenant: ${tenantId}`);


    // Load tenant
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      );
    }

    if (!tenant.shopifyDomain || !tenant.shopifyAccessToken) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 400 }
      );
    }

    // Sync products
    const syncStartTime = new Date();
    const client = createShopifyClient(
      tenant.shopifyDomain,
      tenant.shopifyAccessToken
    );

    const result = await syncProducts(client, tenantId);
    const syncEndTime = new Date();

    return NextResponse.json({
      success: true,
      message: 'Product sync completed',
      timestamp: syncEndTime.toISOString(),
      duration_ms: syncEndTime.getTime() - syncStartTime.getTime(),
      counts: {
        productsSynced: result.success,
        productsFailed: result.failed,
      },
      details: result,
    });
  } catch (error) {
    console.error('Product sync error:', error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
