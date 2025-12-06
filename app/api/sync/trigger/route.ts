import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { extractTokenFromHeader } from '@/lib/auth';
import { ShopifyClient } from '@/lib/shopify';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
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

    // Get tenant's Shopify credentials
    const tenantResult = await query(
      'SELECT shopify_store_url, shopify_api_key FROM tenants WHERE id = $1',
      [tenantId]
    );

    if (!tenantResult.rows[0]) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      );
    }

    const { shopify_store_url, shopify_api_key } = tenantResult.rows[0];

    if (!shopify_store_url || !shopify_api_key) {
      return NextResponse.json(
        { error: 'Shopify not connected' },
        { status: 400 }
      );
    }

    const client = new ShopifyClient(shopify_store_url, shopify_api_key);

    // Sync customers
    const syncLog = {
      id: uuidv4(),
      tenant_id: tenantId,
      entity_type: 'customers',
      status: 'in_progress',
      started_at: new Date(),
    };

    await query(
      'INSERT INTO sync_logs (id, tenant_id, entity_type, status, started_at) VALUES ($1, $2, $3, $4, $5)',
      [syncLog.id, syncLog.tenant_id, syncLog.entity_type, syncLog.status, syncLog.started_at]
    );

    try {
      const customers = await client.getCustomers({ limit: 250 });

      for (const customer of customers) {
        await query(
          `INSERT INTO customers (id, tenant_id, shopify_customer_id, email, first_name, last_name, phone, total_spent, orders_count)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (tenant_id, shopify_customer_id) DO UPDATE SET
           email = EXCLUDED.email, first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name,
           phone = EXCLUDED.phone, total_spent = EXCLUDED.total_spent, orders_count = EXCLUDED.orders_count`,
          [
            uuidv4(),
            tenantId,
            customer.id,
            customer.email,
            customer.first_name,
            customer.last_name,
            customer.phone,
            customer.total_spent,
            customer.orders_count,
          ]
        );
      }

      await query(
        'UPDATE sync_logs SET status = $1, records_synced = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
        ['completed', customers.length, syncLog.id]
      );
    } catch (error) {
      await query(
        'UPDATE sync_logs SET status = $1, error_message = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
        ['failed', (error as Error).message, syncLog.id]
      );
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: 'Data sync initiated',
    });
  } catch (error) {
    console.error('Sync data error:', error);
    return NextResponse.json(
      { error: 'Failed to sync data' },
      { status: 500 }
    );
  }
}
