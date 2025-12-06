// lib/api-key.ts - API key utilities

import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

/**
 * Generate a secure API key for a tenant
 * Format: shopify_sk_<random_hex>
 */
export function generateApiKey(): string {
  const randomPart = crypto.randomBytes(32).toString('hex');
  return `shopify_sk_${randomPart}`;
}

/**
 * Generate and save API key for a tenant
 */
export async function generateTenantApiKey(tenantId: string): Promise<string> {
  const apiKey = generateApiKey();

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { apiKey },
  });

  return apiKey;
}

/**
 * Regenerate API key for a tenant (invalidate old one)
 */
export async function regenerateTenantApiKey(tenantId: string): Promise<string> {
  const newApiKey = generateApiKey();

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { apiKey: newApiKey },
  });

  return newApiKey;
}

/**
 * Verify API key format (basic check)
 */
export function isValidApiKeyFormat(apiKey: string): boolean {
  return apiKey.startsWith('shopify_sk_') && apiKey.length > 11;
}

/**
 * Get masked API key for display (hide most of the key)
 */
export function maskApiKey(apiKey: string): string {
  if (!apiKey || apiKey.length < 8) {
    return '***';
  }
  return apiKey.substring(0, 14) + '...' + apiKey.substring(apiKey.length - 4);
}

/**
 * Hash API key for logging (never store unhashed in logs)
 */
export function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}
