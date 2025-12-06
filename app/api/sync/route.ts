// app/api/sync/route.ts - Master sync endpoint

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { auth } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { fullSync } from '@/lib/shopify/sync';
import { AuthenticationError, AuthorizationError } from '@/lib/errors';

/**
 * POST /api/sync
 * Trigger full sync (customers, products, orders)
 */
export async function POST(req: NextRequest) {
  try {
    // Authentication
    const session = await getServerSession(auth);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get tenant from session
    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { error: 'No tenant associated with session' },
        { status: 400 }
      );
    }

    // Get tenant from database
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      );
    }

    // Check if access token exists
    if (!tenant.shopifyAccessToken || !tenant.shopifyDomain) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 400 }
      );
    }

    // Create Shopify client
    const shopifyClient = createShopifyClient(
      tenant.shopifyDomain,
      tenant.shopifyAccessToken
    );

    // Perform full sync
    const results = await fullSync(shopifyClient, tenantId);

    return NextResponse.json({
      success: true,
      message: 'Full sync completed successfully',
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sync
 * Get last sync status
 */
export async function GET(req: NextRequest) {
  try {
    // Authentication
    const session = await getServerSession(auth);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { error: 'No tenant associated with session' },
        { status: 400 }
      );
    }

    // Get last sync logs
    const logs = await prisma.syncLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

    if (logs.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No sync history found',
        logs: [],
      });
    }

    return NextResponse.json({
      success: true,
      logs,
    });
  } catch (error) {
    console.error('Error fetching sync status:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
