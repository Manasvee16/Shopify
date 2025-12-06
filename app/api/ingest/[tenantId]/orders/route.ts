// app/api/ingest/[tenantId]/orders/route.ts - Order sync endpoint

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { syncOrders } from '@/lib/shopify/sync';

/**
 * POST /api/ingest/:tenantId/orders
 * Sync orders only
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

    console.log(`[INGEST] Order sync initiated for tenant: ${tenantId}`);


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

    // Sync orders
    const syncStartTime = new Date();
    const client = createShopifyClient(
      tenant.shopifyDomain,
      tenant.shopifyAccessToken
    );

    const result = await syncOrders(client, tenantId);
    const syncEndTime = new Date();

    return NextResponse.json({
      success: true,
      message: 'Order sync completed',
      timestamp: syncEndTime.toISOString(),
      duration_ms: syncEndTime.getTime() - syncStartTime.getTime(),
      counts: {
        ordersSynced: result.success,
        ordersFailed: result.failed,
      },
      details: result,
    });
  } catch (error) {
    console.error('Order sync error:', error);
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
