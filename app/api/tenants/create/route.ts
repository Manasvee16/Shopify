// app/api/tenants/create/route.ts - Tenant creation endpoint
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authConfig } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { ValidationError, AuthenticationError } from '@/lib/errors';
import { OnboardingSchema } from '@/lib/validation';
import { generateApiKey, maskApiKey } from '@/lib/api-key';

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authConfig);
    if (!session?.user?.id) {
      throw new AuthenticationError('Not authenticated');
    }

    const body = await request.json();

    // Validate input
    const validation = OnboardingSchema.safeParse(body);
    if (!validation.success) {
      throw new ValidationError(validation.error.errors[0].message);
    }

    const { tenantName, shopifyShopDomain, shopifyAccessToken } = validation.data;

    // Check if tenant with this domain already exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { shopifyShopDomain },
    });

    if (existingTenant) {
      throw new ValidationError(
        'A tenant with this Shopify domain already exists'
      );
    }

    // Get current user to extract email for tenant
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      throw new ValidationError('User not found');
    }

    // Create new tenant
    const apiKey = generateApiKey();
    const tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        email: user.email,
        shopifyShopDomain,
        shopifyAccessToken,
        apiKey, // Store generated API key
        users: {
          connect: { id: session.user.id },
        },
      },
      include: {
        users: true,
      },
    });

    // Update user's tenantId to the newly created tenant
    await prisma.user.update({
      where: { id: session.user.id },
      data: { tenantId: tenant.id },
    });

    return NextResponse.json(
      {
        success: true,
        tenantId: tenant.id,
        tenantName: tenant.name,
        apiKey: maskApiKey(apiKey),
        message: 'Tenant created successfully. Save your API key securely; it will not be displayed again.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Tenant creation error:', error);

    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (error instanceof AuthenticationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create tenant' },
      { status: 500 }
    );
  }
}
