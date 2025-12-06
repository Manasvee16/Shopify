// lib/shopify/webhook-utils.ts - Shopify webhook signature verification

import crypto from 'crypto';

/**
 * Verify Shopify webhook signature using HMAC-SHA256
 * 
 * Shopify includes an X-Shopify-Hmac-SHA256 header with each webhook.
 * We verify this by:
 * 1. Getting the raw request body as a string
 * 2. Computing HMAC-SHA256 of the body using the API secret
 * 3. Comparing with the header value (base64 encoded)
 */
export function verifyShopifyWebhookSignature(
  body: string | Buffer,
  hmacHeader: string,
  apiSecret: string
): boolean {
  try {
    // Convert body to string if it's a buffer
    const bodyString = typeof body === 'string' ? body : body.toString();

    // Compute HMAC-SHA256
    const hmac = crypto
      .createHmac('sha256', apiSecret)
      .update(bodyString, 'utf8')
      .digest('base64');

    // Compare with header value
    return hmac === hmacHeader;
  } catch (error) {
    console.error('Webhook signature verification error:', error);
    return false;
  }
}

/**
 * Extract shop domain from webhook body
 */
export function extractShopDomain(payload: any): string | null {
  return payload.shop?.myshopify_domain || null;
}

/**
 * Parse webhook topic to determine event type
 * Examples: "orders/create", "customers/create", "products/update"
 */
export function parseWebhookTopic(topic: string): {
  entity: 'orders' | 'customers' | 'products' | 'unknown';
  action: 'create' | 'update' | 'delete' | 'unknown';
} {
  const [entity, action] = topic.toLowerCase().split('/');

  return {
    entity: (
      ['orders', 'customers', 'products'].includes(entity)
        ? entity
        : 'unknown'
    ) as any,
    action: (
      ['create', 'update', 'delete'].includes(action) ? action : 'unknown'
    ) as any,
  };
}

/**
 * Webhook payload type definitions
 */
export interface ShopifyWebhookPayload {
  id: string;
  admin_graphql_id: string;
  shop_id: string;
  [key: string]: any;
}

export interface ShopifyOrderWebhook extends ShopifyWebhookPayload {
  id: string;
  order_number: number;
  email: string;
  customer: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  total_price: string;
  currency: string;
  line_items: Array<{
    id: string;
    product_id: string;
    variant_id: string;
    title: string;
    quantity: number;
    price: string;
  }>;
  created_at: string;
}

export interface ShopifyCustomerWebhook extends ShopifyWebhookPayload {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  total_spent: string;
  orders_count: number;
}

export interface ShopifyProductWebhook extends ShopifyWebhookPayload {
  id: string;
  title: string;
  handle: string;
  vendor: string;
  product_type: string;
  variants: Array<{
    id: string;
    sku: string;
    price: string;
  }>;
  created_at: string;
}

/**
 * Request body buffer helper
 * Needed to verify signature before parsing JSON
 */
export async function getRequestBodyBuffer(req: Request): Promise<Buffer> {
  const buffer = await req.arrayBuffer();
  return Buffer.from(buffer);
}

/**
 * Parse and verify webhook in one step
 */
export function parseAndVerifyWebhook(
  body: string | Buffer,
  hmacHeader: string,
  apiSecret: string
): { valid: boolean; payload?: any; error?: string } {
  // Verify signature
  if (!verifyShopifyWebhookSignature(body, hmacHeader, apiSecret)) {
    return {
      valid: false,
      error: 'Invalid webhook signature',
    };
  }

  // Parse JSON
  try {
    const bodyString = typeof body === 'string' ? body : body.toString();
    const payload = JSON.parse(bodyString);
    return {
      valid: true,
      payload,
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Failed to parse JSON payload',
    };
  }
}

/**
 * Get all webhook topics that should be monitored
 */
export const MONITORED_WEBHOOK_TOPICS = [
  'orders/create',
  'orders/updated',
  'customers/create',
  'customers/update',
  'products/create',
  'products/update',
];
