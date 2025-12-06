import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

const WEBHOOK_SECRET = process.env.SHOPIFY_API_SECRET || '';

export async function verifyWebhook(request: NextRequest): Promise<boolean> {
  const hmacHeader = request.headers.get('x-shopify-hmac-sha256');
  const topic = request.headers.get('x-shopify-topic');

  if (!hmacHeader) {
    return false;
  }

  const body = await request.text();
  const hmac = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64');

  return hmac === hmacHeader;
}

export async function handleOrdersWebhook(
  tenantId: string,
  payload: any
) {
  const order = payload;

  try {
    // Find or create customer
    let customerId = null;

    if (order.customer) {
      const customerResult = await query(
        'SELECT id FROM customers WHERE tenant_id = $1 AND shopify_customer_id = $2',
        [tenantId, order.customer.id]
      );

      if (!customerResult.rows[0]) {
        customerId = uuidv4();
        await query(
          `INSERT INTO customers (id, tenant_id, shopify_customer_id, email, first_name, last_name, total_spent, orders_count)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            customerId,
            tenantId,
            order.customer.id,
            order.customer.email,
            order.customer.first_name,
            order.customer.last_name,
            0,
            0,
          ]
        );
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

    console.log(`Webhook: Order ${order.id} synced for tenant ${tenantId}`);
  } catch (error) {
    console.error('Error handling order webhook:', error);
    throw error;
  }
}

export async function handleCustomersWebhook(
  tenantId: string,
  payload: any
) {
  const customer = payload;

  try {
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
        customer.total_spent || 0,
        customer.orders_count || 0,
      ]
    );

    console.log(`Webhook: Customer ${customer.id} synced for tenant ${tenantId}`);
  } catch (error) {
    console.error('Error handling customer webhook:', error);
    throw error;
  }
}

export async function handleProductsWebhook(
  tenantId: string,
  payload: any
) {
  const product = payload;

  try {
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

    console.log(`Webhook: Product ${product.id} synced for tenant ${tenantId}`);
  } catch (error) {
    console.error('Error handling product webhook:', error);
    throw error;
  }
}
