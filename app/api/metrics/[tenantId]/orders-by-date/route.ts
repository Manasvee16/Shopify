// app/api/metrics/[tenantId]/orders-by-date/route.ts - Orders timeline metrics

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/metrics/:tenantId/orders-by-date
 * 
 * Returns orders grouped by date within a date range.
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session
 * - API key-based: x-tenant-api-key header
 * 
 * Query parameters (required):
 * - startDate: ISO date string
 * - endDate: ISO date string
 * 
 * Returns: [{ date, totalOrders, totalRevenue }]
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

    console.log(`[METRICS] Orders by date request for tenant: ${tenantId}`);

    // 2. Validate required parameters
    const searchParams = req.nextUrl.searchParams;
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    if (!startDateStr || !endDateStr) {
      return NextResponse.json(
        { error: 'startDate and endDate are required' },
        { status: 400 }
      );
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 }
      );
    }

    // 3. Fetch orders within date range
    const orders = await prisma.order.findMany({
      where: {
        tenantId,
        processedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        processedAt: true,
        totalPrice: true,
      },
    });

    // 4. Group by date
    const groupedByDate: Record<string, { count: number; revenue: number }> = {};

    orders.forEach((order) => {
      const date = new Date(order.processedAt);
      const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD

      if (!groupedByDate[dateKey]) {
        groupedByDate[dateKey] = { count: 0, revenue: 0 };
      }

      groupedByDate[dateKey].count++;
      groupedByDate[dateKey].revenue += parseFloat(order.totalPrice as any);
    });

    // 5. Convert to array and sort by date
    const results = Object.entries(groupedByDate)
      .map(([date, { count, revenue }]) => ({
        date,
        totalOrders: count,
        totalRevenue: revenue.toFixed(2),
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({
      success: true,
      data: results,
      summary: {
        totalDays: results.length,
        totalOrders: results.reduce((sum, r) => sum + r.totalOrders, 0),
        totalRevenue: results
          .reduce((sum, r) => sum + parseFloat(r.totalRevenue as any), 0)
          .toFixed(2),
      },
      dateRange: { startDate: startDateStr, endDate: endDateStr },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Orders by date metrics error:', error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
