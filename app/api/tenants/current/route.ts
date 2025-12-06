import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getCurrentTenant } from '@/lib/session';
import { ValidationError, AuthenticationError } from '@/lib/errors';

export async function GET(request: NextRequest) {
  try {
    // Get tenantId from query params or use session default
    const tenantId = request.nextUrl.searchParams.get('tenantId') || undefined;

    const tenant = await getCurrentTenant(tenantId || undefined);

    return NextResponse.json({
      success: true,
      tenant,
    });
  } catch (error) {
    console.error('Get current tenant error:', error);

    if (error instanceof AuthenticationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }

    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch tenant' },
      { status: 500 }
    );
  }
}
