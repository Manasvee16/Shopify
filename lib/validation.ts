// Validation schemas using Zod
import { z } from 'zod';

// Auth schemas
export const SignupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const CreateUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  isAdmin: z.boolean().default(false),
});

// Tenant schemas
export const CreateTenantSchema = z.object({
  name: z.string().min(1, 'Tenant name is required'),
  email: z.string().email('Invalid email'),
  shopifyStoreUrl: z.string().optional(),
});

export const UpdateTenantSchema = z.object({
  name: z.string().optional(),
  shopifyStoreUrl: z.string().optional(),
});

// Customer schemas
export const CreateCustomerSchema = z.object({
  shopifyCustomerId: z.number(),
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
});

// Order schemas
export const CreateOrderSchema = z.object({
  customerId: z.string().optional(),
  shopifyOrderId: z.number(),
  orderNumber: z.string(),
  totalPrice: z.number(),
  status: z.string().default('pending'),
  orderDate: z.date(),
});

// Sync schemas
export const SyncRequestSchema = z.object({
  entityType: z.enum(['customers', 'orders', 'products']).optional(),
});

// Onboarding schema
export const OnboardingSchema = z.object({
  tenantName: z.string().min(1, 'Tenant name is required'),
  shopifyShopDomain: z
    .string()
    .min(1, 'Shopify shop domain is required')
    .regex(
      /^[a-zA-Z0-9\-]+\.myshopify\.com$/,
      'Invalid Shopify domain format (must be like: store.myshopify.com)'
    ),
  shopifyAccessToken: z
    .string()
    .min(20, 'Shopify access token is too short')
    .startsWith('shppa_', 'Access token must start with shppa_'),
});

// Type exports
export type SignupInput = z.infer<typeof SignupSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type CreateTenantInput = z.infer<typeof CreateTenantSchema>;
export type UpdateTenantInput = z.infer<typeof UpdateTenantSchema>;
export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
export type SyncRequestInput = z.infer<typeof SyncRequestSchema>;
export type OnboardingInput = z.infer<typeof OnboardingSchema>;
