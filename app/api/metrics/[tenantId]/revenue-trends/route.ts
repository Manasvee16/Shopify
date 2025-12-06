// app/api/metrics/[tenantId]/revenue-trends/route.ts - Revenue trends (week-over-week)

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';

/**
 * Get week number for a date
 */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/**
 * GET /api/metrics/:tenantId/revenue-trends
 * 
 * Returns revenue trends comparing periods (week-over-week or month-over-month).
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session
 * - API key-based: x-tenant-api-key header
 * 
 * Query parameters:
 * - period: 'week' or 'month' (default: 'week')
 * - weeks: Number of periods to compare (default: 4)
 * - startDate: ISO date string (optional, defaults to X weeks ago)
 * 
 * Returns: [{ period: 'Week 1', revenue, orderCount, growth% }]
 */
export async function GET(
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

    console.log(`[METRICS] Revenue trends request for tenant: ${tenantId}`);

    // 2. Parse query parameters
    const searchParams = req.nextUrl.searchParams;
    const periodType = (searchParams.get('period') || 'week') as 'week' | 'month';
    let periods = parseInt(searchParams.get('periods') || '4');

    if (periods < 1 || periods > 52) {
      periods = 4;
    }

    const now = new Date();
    const orders = await prisma.order.findMany({
      where: { tenantId },
      select: {
        processedAt: true,
        totalPrice: true,
      },
      orderBy: {
        processedAt: 'desc',
      },
    });

    // 3. Group orders by period
    const grouped: Record<string, { count: number; revenue: number }> = {};

    orders.forEach((order) => {
      const date = new Date(order.processedAt);
      let periodKey: string;

      if (periodType === 'week') {
        const year = date.getFullYear();
        const week = getWeekNumber(date);
        periodKey = `${year}-W${String(week).padStart(2, '0')}`;
      } else {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        periodKey = `${year}-${month}`;
      }

      if (!grouped[periodKey]) {
        grouped[periodKey] = { count: 0, revenue: 0 };
      }

      grouped[periodKey].count++;
      grouped[periodKey].revenue += parseFloat(order.totalPrice as any);
    });

    // 4. Build trend data
    const trends = Object.entries(grouped)
      .map(([period, { count, revenue }]) => ({
        period,
        orderCount: count,
        revenue: parseFloat(revenue.toFixed(2)),
      }))
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-periods);

    // 5. Calculate growth rates
    const trendsWithGrowth = trends.map((trend, index) => ({
      ...trend,
      growth: index > 0 
        ? (((trend.revenue - trends[index - 1].revenue) / trends[index - 1].revenue) * 100).toFixed(2)
        : null,
    }));

    // 7. Calculate overall stats
    const totalRevenue = trends.reduce((sum, t) => sum + t.revenue, 0);
    const avgRevenue = totalRevenue / trends.length;
    const highestRevenue = Math.max(...trends.map((t) => t.revenue));
    const lowestRevenue = Math.min(...trends.map((t) => t.revenue));

    return NextResponse.json({
      success: true,
      data: trendsWithGrowth,
      summary: {
        periodType,
        periodsAnalyzed: trendsWithGrowth.length,
        totalRevenue: totalRevenue.toFixed(2),
        averageRevenue: avgRevenue.toFixed(2),
        highestRevenue: highestRevenue.toFixed(2),
        lowestRevenue: lowestRevenue.toFixed(2),
        totalOrders: trendsWithGrowth.reduce((sum, t) => sum + t.orderCount, 0),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Revenue trends metrics error:', error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
