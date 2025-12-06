// app/api/sync/products/route.ts - Product-specific sync

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { auth } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { syncProducts, logSyncOperation } from '@/lib/shopify/sync';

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

    await logSyncOperation(tenantId, 'products', 'in_progress');
    const result = await syncProducts(client, tenantId);
    await logSyncOperation(tenantId, 'products', 'completed', result);

    return NextResponse.json({
      success: true,
      message: 'Product sync completed',
      result,
    });
  } catch (error) {
    console.error('Product sync error:', error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
