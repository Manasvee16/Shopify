// app/api/ingest/[tenantId]/full-sync/route.ts - Full data ingestion endpoint

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { syncCustomers, syncProducts, syncOrders } from '@/lib/shopify/sync';

/**
 * POST /api/ingest/:tenantId/full-sync
 * Comprehensive sync: customers, products, orders
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session (web dashboard)
 * - API key-based: x-tenant-api-key header (backend-to-backend)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    const { tenantId } = params;

    // 1. Authenticate tenant request (session or API key)
    const authResult = await authenticateTenantRequest(req, tenantId);
    if (!authResult.valid) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: authResult.statusCode || 401 }
      );
    }

    console.log(`[INGEST] Full sync initiated for tenant: ${tenantId}`);


    // 3. Load tenant and verify credentials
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
        { error: 'Shopify credentials not configured for this tenant' },
        { status: 400 }
      );
    }

    // 4. Create Shopify client
    const shopifyClient = createShopifyClient(
      tenant.shopifyDomain,
      tenant.shopifyAccessToken
    );

    // 5. Sync all entities
    const syncStartTime = new Date();

    const [customersResult, productsResult, ordersResult] = await Promise.all([
      syncCustomers(shopifyClient, tenantId),
      syncProducts(shopifyClient, tenantId),
      syncOrders(shopifyClient, tenantId),
    ]);

    const syncEndTime = new Date();

    // 6. Prepare response
    const response = {
      success: true,
      message: 'Full data ingestion completed',
      timestamp: syncEndTime.toISOString(),
      duration_ms: syncEndTime.getTime() - syncStartTime.getTime(),
      counts: {
        customersSynced: customersResult.success,
        customersFailed: customersResult.failed,
        productsSynced: productsResult.success,
        productsFailed: productsResult.failed,
        ordersSynced: ordersResult.success,
        ordersFailed: ordersResult.failed,
      },
      details: {
        customers: customersResult,
        products: productsResult,
        orders: ordersResult,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Full sync error:', error);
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
