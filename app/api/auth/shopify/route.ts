import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { generateAuthorizationUrl, exchangeAuthCodeForToken } from '@/lib/shopify';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shop = searchParams.get('shop');

    if (!shop) {
      return NextResponse.json(
        { error: 'Shop parameter required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.SHOPIFY_API_KEY!;
    const redirectUri = process.env.SHOPIFY_REDIRECT_URI!;

    const authUrl = generateAuthorizationUrl(shop, apiKey, redirectUri);

    return NextResponse.json({ authUrl });
  } catch (error) {
    console.error('Auth initiation error:', error);
    return NextResponse.json(
      { error: 'Auth initiation failed' },
      { status: 500 }
    );
  }
}
