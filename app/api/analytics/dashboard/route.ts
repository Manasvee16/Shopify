import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { extractTokenFromHeader } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const token = extractTokenFromHeader(request.headers.get('authorization'));

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);

    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const { tenantId } = payload;

    // Get all metrics for dashboard
    const [customerCount, orderCount, revenueResult, ordersLastWeek, topCustomers] =
      await Promise.all([
        query('SELECT COUNT(*) FROM customers WHERE tenant_id = $1', [tenantId]),
        query('SELECT COUNT(*) FROM orders WHERE tenant_id = $1', [tenantId]),
        query(
          'SELECT SUM(total_price) as total_revenue FROM orders WHERE tenant_id = $1 AND order_date >= NOW() - INTERVAL \'30 days\'',
          [tenantId]
        ),
        query(
          'SELECT DATE(order_date) as order_date, COUNT(*) as count FROM orders WHERE tenant_id = $1 AND order_date >= NOW() - INTERVAL \'7 days\' GROUP BY DATE(order_date) ORDER BY order_date',
          [tenantId]
        ),
        query(
          'SELECT c.id, c.first_name, c.last_name, c.email, COUNT(o.id) as order_count, SUM(o.total_price) as total_spent FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE c.tenant_id = $1 GROUP BY c.id ORDER BY total_spent DESC LIMIT 10',
          [tenantId]
        ),
      ]);

    return NextResponse.json({
      totalCustomers: parseInt(customerCount.rows[0].count) || 0,
      totalOrders: parseInt(orderCount.rows[0].count) || 0,
      totalRevenue: parseFloat(revenueResult.rows[0]?.total_revenue || 0),
      ordersLastWeek: ordersLastWeek.rows.map((row: any) => ({
        date: row.order_date,
        orders: parseInt(row.count),
      })),
      topCustomers: topCustomers.rows.map((row: any) => ({
        id: row.id,
        name: `${row.first_name} ${row.last_name}`,
        email: row.email,
        orders: parseInt(row.order_count),
        totalSpent: parseFloat(row.total_spent || 0),
      })),
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to get analytics' },
      { status: 500 }
    );
  }
}
