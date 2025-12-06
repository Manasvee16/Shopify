// lib/shopify/webhook-service.ts - Shopify webhook event handling

import { prisma } from '@/lib/prisma';
import { normalizeCustomer, normalizeProduct, normalizeLineItem, normalizeOrder } from './sync';

/**
 * Find tenant by Shopify domain
 */
export async function findTenantByShopDomain(
  shopDomain: string
): Promise<string | null> {
  const tenant = await prisma.tenant.findFirst({
    where: {
      shopifyDomain: shopDomain,
    },
  });

  return tenant?.id || null;
}

/**
 * Handle order/create or order/update webhook
 */
export async function handleOrderWebhook(
  payload: any,
  tenantId: string,
  action: 'create' | 'update'
): Promise<{ success: boolean; message: string }> {
  try {
    console.log(`[WEBHOOK] Processing order ${action}: ${payload.id}`, {
      tenantId,
      orderNumber: payload.order_number,
    });

    // Normalize order data
    const normalizedOrder = normalizeOrder(payload, tenantId);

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

    console.log(`[WEBHOOK] ✓ Order upserted: ${dbOrder.id}`);

    // Handle customer if included in payload
    if (payload.customer) {
      try {
        const normalizedCustomer = normalizeCustomer(payload.customer, tenantId);
        await prisma.customer.upsert({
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

        console.log(`[WEBHOOK] ✓ Customer upserted with order: ${normalizedCustomer.shopifyCustomerId}`);
      } catch (error) {
        console.warn('[WEBHOOK] Failed to upsert customer with order:', error);
        // Continue - don't fail if customer upsert fails
      }
    }

    // Handle line items
    if (payload.line_items && payload.line_items.length > 0) {
      for (const lineItem of payload.line_items) {
        try {
          const normalizedLineItem = normalizeLineItem(lineItem, dbOrder.id, tenantId);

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
        } catch (error) {
          console.warn(`[WEBHOOK] Failed to upsert line item ${lineItem.id}:`, error);
        }
      }
    }

    return {
      success: true,
      message: `Order ${action} webhook processed successfully`,
    };
  } catch (error) {
    console.error('[WEBHOOK] Order webhook error:', error);
    return {
      success: false,
      message: (error as Error).message,
    };
  }
}

/**
 * Handle customer/create or customer/update webhook
 */
export async function handleCustomerWebhook(
  payload: any,
  tenantId: string,
  action: 'create' | 'update'
): Promise<{ success: boolean; message: string }> {
  try {
    console.log(`[WEBHOOK] Processing customer ${action}: ${payload.id}`, {
      tenantId,
      email: payload.email,
    });

    // Normalize customer data
    const normalizedCustomer = normalizeCustomer(payload, tenantId);

    // Upsert customer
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

    console.log(`[WEBHOOK] ✓ Customer upserted: ${dbCustomer.id}`);

    return {
      success: true,
      message: `Customer ${action} webhook processed successfully`,
    };
  } catch (error) {
    console.error('[WEBHOOK] Customer webhook error:', error);
    return {
      success: false,
      message: (error as Error).message,
    };
  }
}

/**
 * Handle product/create or product/update webhook
 */
export async function handleProductWebhook(
  payload: any,
  tenantId: string,
  action: 'create' | 'update'
): Promise<{ success: boolean; message: string }> {
  try {
    console.log(`[WEBHOOK] Processing product ${action}: ${payload.id}`, {
      tenantId,
      title: payload.title,
    });

    // Normalize product data
    const normalizedProduct = normalizeProduct(payload, tenantId);

    // Upsert product
    const dbProduct = await prisma.product.upsert({
      where: {
        shopifyProductId_tenantId: {
          shopifyProductId: normalizedProduct.shopifyProductId,
          tenantId,
        },
      },
      create: {
        ...normalizedProduct,
        tenantId,
      },
      update: normalizedProduct,
    });

    console.log(`[WEBHOOK] ✓ Product upserted: ${dbProduct.id}`);

    return {
      success: true,
      message: `Product ${action} webhook processed successfully`,
    };
  } catch (error) {
    console.error('[WEBHOOK] Product webhook error:', error);
    return {
      success: false,
      message: (error as Error).message,
    };
  }
}

/**
 * Process webhook based on topic
 */
export async function processWebhook(
  topic: string,
  payload: any,
  tenantId: string
): Promise<{ success: boolean; message: string }> {
  const [entity, action] = topic.toLowerCase().split('/');

  switch (entity) {
    case 'orders':
      return handleOrderWebhook(
        payload,
        tenantId,
        (action as 'create' | 'update') || 'update'
      );

    case 'customers':
      return handleCustomerWebhook(
        payload,
        tenantId,
        (action as 'create' | 'update') || 'update'
      );

    case 'products':
      return handleProductWebhook(
        payload,
        tenantId,
        (action as 'create' | 'update') || 'update'
      );

    default:
      console.warn(`[WEBHOOK] Unknown webhook topic: ${topic}`);
      return {
        success: false,
        message: `Unknown webhook topic: ${topic}`,
      };
  }
}

/**
 * Log webhook event for auditing
 */
export async function logWebhookEvent(
  tenantId: string,
  topic: string,
  status: 'received' | 'processed' | 'failed',
  details?: Record<string, any>
): Promise<void> {
  try {
    await prisma.event.create({
      data: {
        tenantId,
        type: `webhook:${topic}`,
        status,
        metadata: details ? JSON.stringify(details) : null,
      },
    });
  } catch (error) {
    console.warn('[WEBHOOK] Failed to log webhook event:', error);
  }
}
