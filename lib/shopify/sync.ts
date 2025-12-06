// lib/shopify/sync.ts - Shopify Data Synchronization Service

import { ShopifyClient } from './client';
import { prisma } from '@/lib/prisma';
import { DataValidationError } from '@/lib/errors';

/**
 * Normalize Shopify customer to database model
 */
export function normalizeCustomer(
  shopifyCustomer: any,
  tenantId: string
): {
  shopifyCustomerId: string;
  email: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
  totalSpent: string;
  ordersCount: number;
} {
  return {
    shopifyCustomerId: String(shopifyCustomer.id),
    email: shopifyCustomer.email || null,
    firstName: shopifyCustomer.first_name || 'Unknown',
    lastName: shopifyCustomer.last_name || '',
    phone: shopifyCustomer.phone || null,
    totalSpent: shopifyCustomer.total_spent || '0',
    ordersCount: shopifyCustomer.orders_count || 0,
  };
}

/**
 * Normalize Shopify product to database model
 */
export function normalizeProduct(
  shopifyProduct: any,
  tenantId: string
): {
  shopifyProductId: string;
  title: string;
  handle: string;
  vendor: string;
  productType: string;
  status: string;
  sku: string | null;
  price: number | null;
} {
  // Get SKU and price from first variant if available
  let sku: string | null = null;
  let price: number | null = null;

  if (shopifyProduct.variants && shopifyProduct.variants.length > 0) {
    const firstVariant = shopifyProduct.variants[0];
    sku = firstVariant.sku || null;
    price = firstVariant.price ? parseFloat(firstVariant.price) : null;
  }

  return {
    shopifyProductId: String(shopifyProduct.id),
    title: shopifyProduct.title || 'Unknown',
    handle: shopifyProduct.handle || '',
    vendor: shopifyProduct.vendor || '',
    productType: shopifyProduct.product_type || '',
    status: shopifyProduct.status || 'active',
    sku,
    price,
  };
}

/**
 * Normalize Shopify order to database model
 */
export function normalizeOrder(
  shopifyOrder: any,
  tenantId: string,
  customerId?: string
): {
  shopifyOrderId: string;
  orderNumber: string;
  totalPrice: string;
  subtotalPrice: string;
  totalTax: string;
  totalShippingPrice: string;
  currency: string;
  orderStatus: string;
  financialStatus: string;
  fulfillmentStatus: string;
  processedAt: Date;
  customerId?: string;
} {
  return {
    shopifyOrderId: String(shopifyOrder.id),
    orderNumber: String(shopifyOrder.order_number || ''),
    totalPrice: shopifyOrder.total_price || '0',
    subtotalPrice: shopifyOrder.subtotal_price || '0',
    totalTax: shopifyOrder.total_tax || '0',
    totalShippingPrice: shopifyOrder.total_shipping_price || '0',
    currency: shopifyOrder.currency || 'USD',
    orderStatus: shopifyOrder.status || 'pending',
    financialStatus: shopifyOrder.financial_status || 'pending',
    fulfillmentStatus: shopifyOrder.fulfillment_status || 'unshipped',
    processedAt: new Date(shopifyOrder.created_at || new Date()),
    ...(customerId && { customerId }),
  };
}

/**
 * Normalize Shopify line item to database model
 */
export function normalizeLineItem(
  lineItem: any,
  orderId: string,
  tenantId: string
): {
  shopifyProductId: string;
  shopifyVariantId: string;
  title: string;
  quantity: number;
  price: string;
  sku: string | null;
} {
  return {
    shopifyProductId: String(lineItem.product_id),
    shopifyVariantId: String(lineItem.variant_id),
    title: lineItem.title || 'Unknown',
    quantity: lineItem.quantity || 1,
    price: lineItem.price || '0',
    sku: lineItem.sku || null,
  };
}

/**
 * Sync customers from Shopify to database
 */
export async function syncCustomers(
  client: ShopifyClient,
  tenantId: string,
  onProgress?: (count: number) => void
): Promise<{ success: number; failed: number; error?: string }> {
  try {
    console.log(`Starting customer sync for tenant ${tenantId}`);

    // Fetch customers from Shopify
    const customers = await client.fetchCustomers();
    console.log(`Fetched ${customers.length} customers from Shopify`);

    let successCount = 0;
    let failedCount = 0;

    // Sync each customer
    for (const shopifyCustomer of customers) {
      try {
        const normalized = normalizeCustomer(shopifyCustomer, tenantId);

        await prisma.customer.upsert({
          where: {
            shopifyCustomerId_tenantId: {
              shopifyCustomerId: normalized.shopifyCustomerId,
              tenantId,
            },
          },
          create: {
            ...normalized,
            tenantId,
          },
          update: normalized,
        });

        successCount++;
        if (onProgress) onProgress(successCount);
      } catch (error) {
        console.error(`Failed to sync customer ${shopifyCustomer.id}:`, error);
        failedCount++;
      }
    }

    console.log(
      `Customer sync complete: ${successCount} success, ${failedCount} failed`
    );

    return { success: successCount, failed: failedCount };
  } catch (error) {
    console.error('Customer sync error:', error);
    return {
      success: 0,
      failed: 0,
      error: (error as Error).message,
    };
  }
}

/**
 * Sync products from Shopify to database
 */
export async function syncProducts(
  client: ShopifyClient,
  tenantId: string,
  onProgress?: (count: number) => void
): Promise<{ success: number; failed: number; error?: string }> {
  try {
    console.log(`Starting product sync for tenant ${tenantId}`);

    // Fetch products from Shopify
    const products = await client.fetchProducts();
    console.log(`Fetched ${products.length} products from Shopify`);

    let successCount = 0;
    let failedCount = 0;

    // Sync each product
    for (const shopifyProduct of products) {
      try {
        const normalized = normalizeProduct(shopifyProduct, tenantId);

        await prisma.product.upsert({
          where: {
            shopifyProductId_tenantId: {
              shopifyProductId: normalized.shopifyProductId,
              tenantId,
            },
          },
          create: {
            ...normalized,
            tenantId,
          },
          update: normalized,
        });

        successCount++;
        if (onProgress) onProgress(successCount);
      } catch (error) {
        console.error(`Failed to sync product ${shopifyProduct.id}:`, error);
        failedCount++;
      }
    }

    console.log(
      `Product sync complete: ${successCount} success, ${failedCount} failed`
    );

    return { success: successCount, failed: failedCount };
  } catch (error) {
    console.error('Product sync error:', error);
    return {
      success: 0,
      failed: 0,
      error: (error as Error).message,
    };
  }
}

/**
 * Sync orders from Shopify to database
 */
export async function syncOrders(
  client: ShopifyClient,
  tenantId: string,
  onProgress?: (count: number) => void
): Promise<{ success: number; failed: number; error?: string }> {
  try {
    console.log(`Starting order sync for tenant ${tenantId}`);

    // Fetch orders from Shopify
    const orders = await client.fetchOrders();
    console.log(`Fetched ${orders.length} orders from Shopify`);

    let successCount = 0;
    let failedCount = 0;

    // Sync each order
    for (const shopifyOrder of orders) {
      try {
        let customerId: string | undefined;

        // Find or create customer if order has customer data
        if (shopifyOrder.customer) {
          const normalizedCustomer = normalizeCustomer(
            shopifyOrder.customer,
            tenantId
          );
          const dbCustomer = await prisma.customer.upsert({
            where: {
              shopifyCustomerId_tenantId: {
                shopifyCustomerId: normalizedCustomer.shopifyCustomerId,
                tenantId,
              },
            },
            create: {
              ...normalizedCustomer,
              tenantId,
            },
            update: normalizedCustomer,
          });
          customerId = dbCustomer.id;
        }

        // Normalize order
        const normalizedOrder = normalizeOrder(
          shopifyOrder,
          tenantId,
          customerId
        );

        // Upsert order
        const dbOrder = await prisma.order.upsert({
          where: {
            shopifyOrderId_tenantId: {
              shopifyOrderId: normalizedOrder.shopifyOrderId,
              tenantId,
            },
          },
          create: {
            ...normalizedOrder,
            tenantId,
          },
          update: normalizedOrder,
        });

        // Sync line items
        if (shopifyOrder.line_items && shopifyOrder.line_items.length > 0) {
          for (const lineItem of shopifyOrder.line_items) {
            const normalizedLineItem = normalizeLineItem(
              lineItem,
              dbOrder.id,
              tenantId
            );

            await prisma.orderItem.upsert({
              where: {
                id: `${dbOrder.id}_${lineItem.id}`,
              },
              create: {
                id: `${dbOrder.id}_${lineItem.id}`,
                orderId: dbOrder.id,
                ...normalizedLineItem,
              },
              update: normalizedLineItem,
            });
          }
        }

        successCount++;
        if (onProgress) onProgress(successCount);
      } catch (error) {
        console.error(`Failed to sync order ${shopifyOrder.id}:`, error);
        failedCount++;
      }
    }

    console.log(
      `Order sync complete: ${successCount} success, ${failedCount} failed`
    );

    return { success: successCount, failed: failedCount };
  } catch (error) {
    console.error('Order sync error:', error);
    return {
      success: 0,
      failed: 0,
      error: (error as Error).message,
    };
  }
}

/**
 * Log sync operation to database
 */
export async function logSyncOperation(
  tenantId: string,
  entityType: 'customers' | 'products' | 'orders',
  status: 'in_progress' | 'completed' | 'failed',
  result?: {
    success: number;
    failed: number;
    error?: string;
  }
): Promise<void> {
  try {
    await prisma.syncLog.create({
      data: {
        tenantId,
        entityType,
        status,
        result: result ? JSON.stringify(result) : null,
        completedAt:
          status === 'completed' || status === 'failed'
            ? new Date()
            : undefined,
      },
    });
  } catch (error) {
    console.error('Failed to log sync operation:', error);
  }
}

/**
 * Full sync operation: customers, products, orders
 */
export async function fullSync(
  client: ShopifyClient,
  tenantId: string
): Promise<{
  customers: { success: number; failed: number; error?: string };
  products: { success: number; failed: number; error?: string };
  orders: { success: number; failed: number; error?: string };
}> {
  const results = {
    customers: { success: 0, failed: 0 },
    products: { success: 0, failed: 0 },
    orders: { success: 0, failed: 0 },
  };

  try {
    // Log start
    await logSyncOperation(tenantId, 'customers', 'in_progress');

    // Sync customers
    results.customers = await syncCustomers(client, tenantId);
    await logSyncOperation(tenantId, 'customers', 'completed', results.customers);

    // Sync products
    await logSyncOperation(tenantId, 'products', 'in_progress');
    results.products = await syncProducts(client, tenantId);
    await logSyncOperation(tenantId, 'products', 'completed', results.products);

    // Sync orders
    await logSyncOperation(tenantId, 'orders', 'in_progress');
    results.orders = await syncOrders(client, tenantId);
    await logSyncOperation(tenantId, 'orders', 'completed', results.orders);

    return results;
  } catch (error) {
    console.error('Full sync error:', error);
    throw error;
  }
}
