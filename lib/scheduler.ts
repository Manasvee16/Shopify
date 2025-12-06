import cron from 'node-cron';
import { query } from './db';
import { ShopifyClient } from './shopify';
import { v4 as uuidv4 } from 'uuid';

let isSchedulerRunning = false;

export function startScheduler() {
  if (isSchedulerRunning) {
    console.log('Scheduler already running');
    return;
  }

  console.log('Starting data sync scheduler...');
  isSchedulerRunning = true;

  // Run every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('Running scheduled data sync...');
    await syncAllTenants();
  });

  // Also allow manual triggers through API
}

async function syncAllTenants() {
  try {
    const tenantsResult = await query('SELECT id, shopify_store_url, shopify_api_key FROM tenants WHERE shopify_api_key IS NOT NULL');

    for (const tenant of tenantsResult.rows) {
      try {
        await syncTenantData(tenant.id, tenant.shopify_store_url, tenant.shopify_api_key);
      } catch (error) {
        console.error(`Error syncing tenant ${tenant.id}:`, error);
      }
    }
  } catch (error) {
    console.error('Error in scheduled sync:', error);
  }
}

export async function syncTenantData(tenantId: string, storeUrl: string, apiKey: string) {
  const client = new ShopifyClient(storeUrl, apiKey);

  // Sync Customers
  await syncCustomers(tenantId, client);

  // Sync Products
  await syncProducts(tenantId, client);

  // Sync Orders
  await syncOrders(tenantId, client);
}

async function syncCustomers(tenantId: string, client: ShopifyClient) {
  const syncLogId = uuidv4();

  try {
    await query(
      'INSERT INTO sync_logs (id, tenant_id, entity_type, status, started_at) VALUES ($1, $2, $3, $4, $5)',
      [syncLogId, tenantId, 'customers', 'in_progress', new Date()]
    );

    const customers = await client.getCustomers({ limit: 250 });
    let synced = 0;

    for (const customer of customers) {
      await query(
        `INSERT INTO customers (id, tenant_id, shopify_customer_id, email, first_name, last_name, phone, total_spent, orders_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (tenant_id, shopify_customer_id) DO UPDATE SET
         email = EXCLUDED.email, first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name,
         phone = EXCLUDED.phone, total_spent = EXCLUDED.total_spent, orders_count = EXCLUDED.orders_count, updated_at = CURRENT_TIMESTAMP`,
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
      synced++;
    }

    await query(
      'UPDATE sync_logs SET status = $1, records_synced = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['completed', synced, syncLogId]
    );

    console.log(`Synced ${synced} customers for tenant ${tenantId}`);
  } catch (error) {
    await query(
      'UPDATE sync_logs SET status = $1, error_message = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['failed', (error as Error).message, syncLogId]
    );
    throw error;
  }
}

async function syncProducts(tenantId: string, client: ShopifyClient) {
  const syncLogId = uuidv4();

  try {
    await query(
      'INSERT INTO sync_logs (id, tenant_id, entity_type, status, started_at) VALUES ($1, $2, $3, $4, $5)',
      [syncLogId, tenantId, 'products', 'in_progress', new Date()]
    );

    const products = await client.getProducts({ limit: 250 });
    let synced = 0;

    for (const product of products) {
      await query(
        `INSERT INTO products (id, tenant_id, shopify_product_id, title, description, vendor, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (tenant_id, shopify_product_id) DO UPDATE SET
         title = EXCLUDED.title, description = EXCLUDED.description, vendor = EXCLUDED.vendor, status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP`,
        [
          uuidv4(),
          tenantId,
          product.id,
          product.title,
          product.body_html,
          product.vendor,
          product.status,
        ]
      );
      synced++;
    }

    await query(
      'UPDATE sync_logs SET status = $1, records_synced = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['completed', synced, syncLogId]
    );

    console.log(`Synced ${synced} products for tenant ${tenantId}`);
  } catch (error) {
    await query(
      'UPDATE sync_logs SET status = $1, error_message = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['failed', (error as Error).message, syncLogId]
    );
    throw error;
  }
}

async function syncOrders(tenantId: string, client: ShopifyClient) {
  const syncLogId = uuidv4();

  try {
    await query(
      'INSERT INTO sync_logs (id, tenant_id, entity_type, status, started_at) VALUES ($1, $2, $3, $4, $5)',
      [syncLogId, tenantId, 'orders', 'in_progress', new Date()]
    );

    // Get last sync time to only fetch new orders
    const lastSyncResult = await query(
      'SELECT MAX(created_at) as last_sync FROM orders WHERE tenant_id = $1',
      [tenantId]
    );

    const orders = await client.getOrders({ limit: 250 });
    let synced = 0;

    for (const order of orders) {
      // Find or create customer
      let customerId = null;

      if (order.customer) {
        const customerResult = await query(
          'SELECT id FROM customers WHERE tenant_id = $1 AND shopify_customer_id = $2',
          [tenantId, order.customer.id]
        );

        if (!customerResult.rows[0]) {
          const newCustomerId = uuidv4();
          await query(
            `INSERT INTO customers (id, tenant_id, shopify_customer_id, email, first_name, last_name, total_spent, orders_count)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              newCustomerId,
              tenantId,
              order.customer.id,
              order.customer.email,
              order.customer.first_name,
              order.customer.last_name,
              0,
              0,
            ]
          );
          customerId = newCustomerId;
        } else {
          customerId = customerResult.rows[0].id;
        }
      }

      const orderId = uuidv4();

      await query(
        `INSERT INTO orders (id, tenant_id, customer_id, shopify_order_id, order_number, total_price, subtotal_price, total_tax, total_shipping, currency, status, financial_status, fulfillment_status, order_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (tenant_id, shopify_order_id) DO UPDATE SET
         status = EXCLUDED.status, financial_status = EXCLUDED.financial_status, fulfillment_status = EXCLUDED.fulfillment_status, updated_at = CURRENT_TIMESTAMP`,
        [
          orderId,
          tenantId,
          customerId,
          order.id,
          order.order_number,
          order.total_price,
          order.subtotal_price,
          order.total_tax,
          order.total_shipping,
          order.currency,
          order.status,
          order.financial_status,
          order.fulfillment_status,
          new Date(order.created_at),
        ]
      );

      // Sync order items
      for (const item of order.line_items) {
        await query(
          `INSERT INTO order_items (id, order_id, shopify_product_id, shopify_variant_id, title, quantity, price, sku)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            uuidv4(),
            orderId,
            item.product_id,
            item.variant_id,
            item.title,
            item.quantity,
            item.price,
            item.sku,
          ]
        );
      }

      synced++;
    }

    await query(
      'UPDATE sync_logs SET status = $1, records_synced = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['completed', synced, syncLogId]
    );

    console.log(`Synced ${synced} orders for tenant ${tenantId}`);
  } catch (error) {
    await query(
      'UPDATE sync_logs SET status = $1, error_message = $2, completed_at = CURRENT_TIMESTAMP WHERE id = $3',
      ['failed', (error as Error).message, syncLogId]
    );
    throw error;
  }
}

export { syncAllTenants };
