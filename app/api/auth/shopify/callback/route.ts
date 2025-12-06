import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { exchangeAuthCodeForToken } from '@/lib/shopify';
import { generateToken } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const shop = searchParams.get('shop');
    const state = searchParams.get('state');

    if (!code || !shop) {
      return NextResponse.json(
        { error: 'Code and shop parameters required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.SHOPIFY_API_KEY!;
    const apiSecret = process.env.SHOPIFY_API_SECRET!;
    const redirectUri = process.env.SHOPIFY_REDIRECT_URI!;

    // Exchange code for access token
    const { access_token } = await exchangeAuthCodeForToken(shop, code, {
      apiKey,
      apiSecret,
      redirectUri,
    });

    // Store in database
    const tenantResult = await query(
      'SELECT id FROM tenants WHERE shopify_store_url = $1',
      [shop]
    );

    let tenantId: string;

    if (tenantResult.rows[0]) {
      tenantId = tenantResult.rows[0].id;
      await query(
        'UPDATE tenants SET shopify_api_key = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [access_token, tenantId]
      );
    } else {
      tenantId = uuidv4();
      await query(
        'INSERT INTO tenants (id, name, email, shopify_store_url, shopify_api_key) VALUES ($1, $2, $3, $4, $5)',
        [tenantId, shop.replace('.myshopify.com', ''), `${shop}@shopify`, shop, access_token]
      );
    }

    // Generate user session token
    const userResult = await query(
      'SELECT id FROM users WHERE tenant_id = $1',
      [tenantId]
    );

    let userId = userResult.rows[0]?.id;

    if (!userId) {
      userId = uuidv4();
      await query(
        'INSERT INTO users (id, tenant_id, email, password_hash, is_admin) VALUES ($1, $2, $3, $4, $5)',
        [userId, tenantId, `${shop}@shopify`, 'oauth', true]
      );
    }

    const token = generateToken({ userId, tenantId, email: `${shop}@shopify` });

    // Redirect to dashboard with token
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${appUrl}/dashboard?token=${token}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.json(
      { error: 'OAuth callback failed' },
      { status: 500 }
    );
  }
}
