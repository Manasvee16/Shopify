import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  verifyShopifyWebhookSignature,
  extractShopDomain,
  MONITORED_WEBHOOK_TOPICS,
} from '@/lib/shopify/webhook-utils';
import {
  findTenantByShopDomain,
  processWebhook,
  logWebhookEvent,
} from '@/lib/shopify/webhook-service';

/**
 * POST /api/webhooks/shopify
 * 
 * Receives webhooks from Shopify store.
 * 
 * Required headers:
 * - X-Shopify-Hmac-SHA256: HMAC signature for verification
 * - X-Shopify-Topic: Webhook topic (e.g., "orders/create")
 * - X-Shopify-Shop-Api-Call-Limit: API call limit info
 * 
 * Setup in Shopify:
 * 1. Go to your Shopify dev store settings
 * 2. Settings → Apps and integrations → Webhooks
 * 3. Add webhook with URL: https://yourdomain.com/api/webhooks/shopify
 * 4. Select events: orders/create, orders/updated, customers/create, etc.
 * 5. Use Shopify REST Admin API 2024-01
 */
export async function POST(req: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    // 1. Get headers
    const hmacHeader = req.headers.get('X-Shopify-Hmac-SHA256');
    const topic = req.headers.get('X-Shopify-Topic');
    const apiCallLimit = req.headers.get('X-Shopify-API-Call-Limit');

    console.log(`[WEBHOOK ${requestId}] Received webhook:`, {
      topic,
      hasSignature: !!hmacHeader,
    });

    // 2. Validate required headers
    if (!hmacHeader || !topic) {
      console.warn(`[WEBHOOK ${requestId}] Missing required headers`);
      return NextResponse.json(
        { error: 'Missing required headers' },
        { status: 400 }
      );
    }

    // 3. Get raw body for signature verification
    const body = await req.text();

    // 4. Get Shopify API secret
    const shopifyApiSecret = process.env.SHOPIFY_API_SECRET;
    if (!shopifyApiSecret) {
      console.error('[WEBHOOK] SHOPIFY_API_SECRET not configured');
      return NextResponse.json(
        { error: 'Server misconfigured' },
        { status: 500 }
      );
    }

    // 5. Verify signature
    const signatureValid = verifyShopifyWebhookSignature(
      body,
      hmacHeader,
      shopifyApiSecret
    );

    if (!signatureValid) {
      console.warn(
        `[WEBHOOK ${requestId}] Invalid signature - rejecting webhook`
      );
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    console.log(`[WEBHOOK ${requestId}] ✓ Signature verified`);

    // 6. Parse JSON payload
    let payload: any;
    try {
      payload = JSON.parse(body);
    } catch (error) {
      console.error(`[WEBHOOK ${requestId}] Failed to parse JSON:`, error);
      return NextResponse.json(
        { error: 'Invalid JSON' },
        { status: 400 }
      );
    }

    // 7. Extract shop domain from payload
    const payloadShopDomain = extractShopDomain(payload);
    if (!payloadShopDomain) {
      console.warn(`[WEBHOOK ${requestId}] Missing shop domain in payload`);
      return NextResponse.json(
        { error: 'Missing shop domain' },
        { status: 400 }
      );
    }

    // 8. Find tenant by shop domain
    const tenantId = await findTenantByShopDomain(payloadShopDomain);
    if (!tenantId) {
      console.warn(
        `[WEBHOOK ${requestId}] No tenant found for shop domain: ${payloadShopDomain}`
      );

      // Log failed webhook attempt
      try {
        await prisma.event.create({
          data: {
            tenantId: 'unknown',
            type: `webhook:${topic}:no_tenant`,
            status: 'failed',
            metadata: JSON.stringify({
              shopDomain: payloadShopDomain,
              requestId,
            }),
          },
        });
      } catch (error) {
        console.warn('[WEBHOOK] Failed to log event:', error);
      }

      // Return 202 Accepted anyway (Shopify may retry)
      return NextResponse.json(
        { warning: 'Tenant not found, but webhook accepted' },
        { status: 202 }
      );
    }

    console.log(`[WEBHOOK ${requestId}] ✓ Found tenant: ${tenantId}`);

    // 9. Check if topic is monitored
    if (!MONITORED_WEBHOOK_TOPICS.includes(topic)) {
      console.log(
        `[WEBHOOK ${requestId}] Topic not monitored: ${topic} - ignoring`
      );

      return NextResponse.json(
        { message: 'Topic not monitored but accepted' },
        { status: 202 }
      );
    }

    // 10. Log webhook received
    await logWebhookEvent(tenantId, topic, 'received', {
      requestId,
      shopDomain: payloadShopDomain,
    });

    // 11. Process webhook
    console.log(`[WEBHOOK ${requestId}] Processing webhook...`);
    const result = await processWebhook(topic, payload, tenantId);

    if (result.success) {
      console.log(
        `[WEBHOOK ${requestId}] ✓ Webhook processed successfully`,
        result.message
      );

      // Log successful processing
      await logWebhookEvent(tenantId, topic, 'processed', {
        requestId,
        message: result.message,
      });

      return NextResponse.json(
        {
          success: true,
          message: result.message,
          requestId,
        },
        { status: 200 }
      );
    } else {
      console.error(
        `[WEBHOOK ${requestId}] ✗ Webhook processing failed:`,
        result.message
      );

      // Log failed processing
      await logWebhookEvent(tenantId, topic, 'failed', {
        requestId,
        error: result.message,
      });

      // Return 202 to acknowledge receipt (even though processing failed)
      return NextResponse.json(
        {
          success: false,
          message: result.message,
          requestId,
        },
        { status: 202 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: (error as Error).message,
        requestId,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/webhooks/shopify
 * Health check endpoint
 */
export async function GET(req: NextRequest) {
  const hasSecret = !!process.env.SHOPIFY_API_SECRET;

  return NextResponse.json({
    status: 'ok',
    message: 'Shopify webhook endpoint is ready',
    endpoint: '/api/webhooks/shopify',
    method: 'POST',
    signatures_verified: hasSecret,
    monitored_topics: [
      'orders/create',
      'orders/updated',
      'customers/create',
      'customers/update',
      'products/create',
      'products/update',
    ],
  });
}
