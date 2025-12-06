// app/api/tenants/update/route.ts - Update tenant details
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getCurrentTenant } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { ValidationError, AuthenticationError } from '@/lib/errors';
import { z } from 'zod';

const UpdateTenantSchema = z.object({
  name: z.string().min(1, 'Tenant name required').optional(),
  shopifyShopDomain: z
    .string()
    .regex(
      /^[a-zA-Z0-9\-]+\.myshopify\.com$/,
      'Invalid Shopify domain format'
    )
    .optional(),
  shopifyAccessToken: z
    .string()
    .min(20, 'Invalid access token')
    .optional(),
});

export async function PUT(request: NextRequest) {
  try {
    const tenantId = request.nextUrl.searchParams.get('tenantId');
    
    // Verify access
    const tenant = await getCurrentTenant(tenantId || undefined);

    const body = await request.json();
    const validation = UpdateTenantSchema.safeParse(body);

    if (!validation.success) {
      throw new ValidationError(validation.error.errors[0].message);
    }

    const { name, shopifyShopDomain, shopifyAccessToken } = validation.data;

    // Check if domain is being changed and if new domain is available
    if (shopifyShopDomain && shopifyShopDomain !== tenant.shopifyShopDomain) {
      const existing = await prisma.tenant.findUnique({
        where: { shopifyShopDomain },
      });

      if (existing) {
        throw new ValidationError(
          'This Shopify domain is already registered'
        );
      }
    }

    // Update tenant
    const updated = await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        ...(name && { name }),
        ...(shopifyShopDomain && { shopifyShopDomain }),
        ...(shopifyAccessToken && { shopifyAccessToken }),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      tenant: updated,
    });
  } catch (error) {
    console.error('Update tenant error:', error);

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
      { error: 'Failed to update tenant' },
      { status: 500 }
    );
  }
}
