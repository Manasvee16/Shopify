// app/api/cron/sync-all-tenants/route.ts - Scheduler route for syncing all tenants

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createShopifyClient } from '@/lib/shopify/client';
import { fullSync } from '@/lib/shopify/sync';

/**
 * POST /api/cron/sync-all-tenants
 * 
 * Cron-triggered endpoint that syncs all tenants' data.
 * 
 * Security:
 * - Should be called only by trusted cron schedulers (GitHub Actions, Vercel Cron, etc.)
 * - Add authorization header check: "Authorization: Bearer <CRON_SECRET>"
 * - Deploy in production with IP allowlist if possible
 * 
 * Usage:
 * - GitHub Actions: Call this endpoint in a scheduled workflow
 * - Vercel Cron: Add route to vercel.json with cron expression
 * - External service: Call with curl or HTTP client at regular intervals
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Validate cron authorization
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      console.warn('CRON_SECRET not configured - allowing request (development mode)');
    } else if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    } else {
      const token = authHeader.substring('Bearer '.length);
      if (token !== cronSecret) {
        return NextResponse.json(
          { error: 'Invalid cron secret' },
          { status: 403 }
        );
      }
    }

    console.log('[CRON] Starting full sync for all tenants');
    const syncStartTime = new Date();

    // 2. Fetch all active tenants with Shopify credentials
    const tenants = await prisma.tenant.findMany({
      where: {
        shopifyDomain: { not: null },
        shopifyAccessToken: { not: null },
        // Optional: Add isActive field if you implement it
      },
    });

    console.log(`[CRON] Found ${tenants.length} tenants to sync`);

    if (tenants.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No tenants to sync',
        tenants_count: 0,
        results: [],
        timestamp: new Date().toISOString(),
      });
    }

    // 3. Sync each tenant in parallel
    const syncPromises = tenants.map(async (tenant) => {
      try {
        console.log(`[CRON] Syncing tenant: ${tenant.id} (${tenant.name})`);

        const client = createShopifyClient(
          tenant.shopifyDomain!,
          tenant.shopifyAccessToken!
        );

        const result = await fullSync(client, tenant.id);

        console.log(`[CRON] ✓ Tenant ${tenant.id} sync completed:`, result);

        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          status: 'success',
          result,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        console.error(`[CRON] ✗ Tenant ${tenant.id} sync failed:`, error);

        return {
          tenantId: tenant.id,
          tenantName: tenant.name,
          status: 'error',
          error: (error as Error).message,
          timestamp: new Date().toISOString(),
        };
      }
    });

    const results = await Promise.allSettled(syncPromises);

    // 4. Aggregate results
    const syncEndTime = new Date();
    const successCount = results.filter(
      (r) => r.status === 'fulfilled' && r.value.status === 'success'
    ).length;
    const errorCount = results.filter(
      (r) => r.status === 'rejected' || r.value.status === 'error'
    ).length;

    const aggregatedResults = results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => (r as PromiseFulfilledResult<any>).value);

    console.log(`[CRON] Sync complete: ${successCount} succeeded, ${errorCount} failed`);

    // 5. Create a cron job log entry (optional)
    try {
      await prisma.syncLog.create({
        data: {
          tenantId: 'system', // Special marker for system-wide sync
          entityType: 'orders', // Dummy value
          status: 'completed',
          result: JSON.stringify({
            total_tenants: tenants.length,
            successful: successCount,
            failed: errorCount,
            duration_ms: syncEndTime.getTime() - syncStartTime.getTime(),
          }),
          completedAt: syncEndTime,
        },
      });
    } catch (error) {
      console.warn('[CRON] Failed to log cron job:', error);
      // Don't fail the response if logging fails
    }

    return NextResponse.json({
      success: true,
      message: `Cron sync completed: ${successCount} succeeded, ${errorCount} failed`,
      total_tenants: tenants.length,
      successful: successCount,
      failed: errorCount,
      duration_ms: syncEndTime.getTime() - syncStartTime.getTime(),
      results: aggregatedResults,
      timestamp: syncEndTime.toISOString(),
    });
  } catch (error) {
    console.error('[CRON] Unexpected error:', error);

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

/**
 * GET /api/cron/sync-all-tenants
 * Health check endpoint
 */
export async function GET(req: NextRequest) {
  return NextResponse.json({
    status: 'ok',
    message: 'Cron endpoint is available. Use POST to trigger sync.',
    endpoint: '/api/cron/sync-all-tenants',
    method: 'POST',
    requires_auth: !!process.env.CRON_SECRET,
  });
}
