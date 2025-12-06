// app/api/sync/customers/route.ts - Customer-specific sync

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { auth } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { syncCustomers, logSyncOperation } from '@/lib/shopify/sync';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(auth);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { error: 'No tenant associated with session' },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant || !tenant.shopifyAccessToken || !tenant.shopifyDomain) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 400 }
      );
    }

    const client = createShopifyClient(
      tenant.shopifyDomain,
      tenant.shopifyAccessToken
    );

    await logSyncOperation(tenantId, 'customers', 'in_progress');
    const result = await syncCustomers(client, tenantId);
    await logSyncOperation(tenantId, 'customers', 'completed', result);

    return NextResponse.json({
      success: true,
      message: 'Customer sync completed',
      result,
    });
  } catch (error) {
    console.error('Customer sync error:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
