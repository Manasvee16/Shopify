// Shopify API client - constants and configuration
export const SHOPIFY_API_VERSION = '2024-01';

export const SHOPIFY_SCOPES = [
  'read_customers',
  'read_orders',
  'read_products',
  'write_webhooks',
  'read_webhooks',
] as const;

export const SHOPIFY_WEBHOOK_TOPICS = [
  'orders/create',
  'orders/updated',
  'customers/create',
  'customers/update',
  'products/create',
  'products/update',
] as const;
