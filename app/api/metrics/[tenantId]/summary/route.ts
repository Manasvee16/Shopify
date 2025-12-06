// app/api/metrics/[tenantId]/summary/route.ts - Summary metrics endpoint

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/metrics/:tenantId/summary
 * 
 * Returns high-level metrics for a tenant:
 * - totalCustomers: Total count of customers
 * - totalOrders: Total orders (within optional date range)
 * - totalRevenue: Sum of all order totalPrice
 * - averageOrderValue: totalRevenue / totalOrders
 * - repeatCustomersCount: Customers with multiple orders
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session
 * - API key-based: x-tenant-api-key header
 * 
 * Query parameters:
 * - startDate: ISO date string (optional)
 * - endDate: ISO date string (optional)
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

    console.log(`[METRICS] Summary request for tenant: ${tenantId}`);


    // 3. Parse query parameters
    const searchParams = req.nextUrl.searchParams;
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    const whereClause: any = { tenantId };

    if (startDateStr && endDateStr) {
      const startDate = new Date(startDateStr);
      const endDate = new Date(endDateStr);

      whereClause.processedAt = {
        gte: startDate,
        lte: endDate,
      };
    }

    // 4. Fetch metrics
    const [
      totalCustomersResult,
      totalOrdersResult,
      totalRevenueResult,
      repeatCustomersResult,
    ] = await Promise.all([
      // Total customers
      prisma.customer.count({
        where: { tenantId },
      }),

      // Total orders
      prisma.order.count({
        where: whereClause,
      }),

      // Total revenue (sum of order totalPrice)
      prisma.order.aggregate({
        where: whereClause,
        _sum: {
          totalPrice: true,
        },
      }),

      // Repeat customers (customers with 2+ orders)
      prisma.customer.count({
        where: {
          tenantId,
          orders: {
            some: {},
          },
        },
      }),
    ]);

    const totalRevenue = totalRevenueResult._sum.totalPrice
      ? parseFloat(totalRevenueResult._sum.totalPrice as any)
      : 0;

    const averageOrderValue =
      totalOrdersResult > 0 ? totalRevenue / totalOrdersResult : 0;

    return NextResponse.json({
      success: true,
      data: {
        totalCustomers: totalCustomersResult,
        totalOrders: totalOrdersResult,
        totalRevenue: totalRevenue.toFixed(2),
        averageOrderValue: averageOrderValue.toFixed(2),
        repeatCustomersCount: repeatCustomersResult,
        dateRange: startDateStr && endDateStr ? { startDate: startDateStr, endDate: endDateStr } : null,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Summary metrics error:', error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
