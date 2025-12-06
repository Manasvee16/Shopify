// app/api/metrics/[tenantId]/top-customers/route.ts - Top customers by spend

import { NextRequest, NextResponse } from 'next/server';
import { authenticateTenantRequest } from '@/lib/middleware/tenant-auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/metrics/:tenantId/top-customers
 * 
 * Returns top customers by total spend.
 * 
 * Authentication methods:
 * - Session-based: NextAuth user session
 * - API key-based: x-tenant-api-key header
 * 
 * Query parameters:
 * - limit: Number of customers to return (default: 5, max: 100)
 * - startDate: ISO date string (optional)
 * - endDate: ISO date string (optional)
 * 
 * Returns: [{ customerId, name, email, totalSpend, orderCount }]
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

    console.log(`[METRICS] Top customers request for tenant: ${tenantId}`);

    // 2. Parse query parameters
    const searchParams = req.nextUrl.searchParams;
    let limit = parseInt(searchParams.get('limit') || '5');
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    // Validate limit
    if (limit < 1 || limit > 100) {
      limit = 5;
    }

    const dateFilter: any = {};
    if (startDateStr && endDateStr) {
      const startDate = new Date(startDateStr);
      const endDate = new Date(endDateStr);

      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
        dateFilter.processedAt = {
          gte: startDate,
          lte: endDate,
        };
      }
    }

    // 3. Fetch customers with their orders
    const customers = await prisma.customer.findMany({
      where: { tenantId },
      select: {
        id: true,
        shopifyCustomerId: true,
        firstName: true,
        lastName: true,
        email: true,
        orders: {
          where: dateFilter,
          select: {
            totalPrice: true,
          },
        },
      },
    });

    // 5. Calculate totals and sort
    const customersWithMetrics = customers
      .map((customer) => {
        const totalSpend = customer.orders.reduce(
          (sum, order) => sum + parseFloat(order.totalPrice as any),
          0
        );

        return {
          customerId: customer.id,
          shopifyCustomerId: customer.shopifyCustomerId,
          name: `${customer.firstName} ${customer.lastName}`.trim(),
          email: customer.email || 'N/A',
          totalSpend: totalSpend.toFixed(2),
          orderCount: customer.orders.length,
        };
      })
      .filter((c) => c.orderCount > 0) // Only customers with orders
      .sort((a, b) => parseFloat(b.totalSpend) - parseFloat(a.totalSpend))
      .slice(0, limit);

    return NextResponse.json({
      success: true,
      data: customersWithMetrics,
      summary: {
        limit,
        totalCustomersReturned: customersWithMetrics.length,
        combinedRevenue: customersWithMetrics
          .reduce((sum, c) => sum + parseFloat(c.totalSpend as any), 0)
          .toFixed(2),
        combinedOrders: customersWithMetrics.reduce((sum, c) => sum + c.orderCount, 0),
      },
      dateRange: startDateStr && endDateStr ? { startDate: startDateStr, endDate: endDateStr } : null,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Top customers metrics error:', error);
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
