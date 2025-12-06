// STEP3_API_REFERENCE.md - Authentication & Tenant API Documentation

# STEP 3 - Authentication & Tenant Onboarding - API Reference

## Overview

STEP 3 implements a complete authentication system with NextAuth.js and multi-tenant onboarding workflow.

**Key Components:**
- NextAuth credentials provider with email/password
- Prisma database adapter
- Session-based multi-tenant routing
- Tenant creation and management
- User profile management

---

## Authentication Endpoints

### POST /api/auth/signup
**Create a new user account**

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (201):**
```json
{
  "success": true,
  "user": {
    "id": "clh1234567...",
    "email": "user@example.com",
    "name": "user"
  }
}
```

**Errors:**
- 400: User already exists / Invalid email / Password too short
- 500: Server error

---

### POST /api/auth/login
**Authenticate user (API endpoint)**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "clh1234567...",
    "email": "user@example.com",
    "name": "user",
    "tenantId": "tenant_123..."
  }
}
```

**Errors:**
- 400: Invalid email or password format
- 401: Invalid credentials / Account uses OAuth
- 500: Server error

---

### POST /api/auth/logout
**Logout user**

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Content-Type: application/json"
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### GET /api/auth/profile
**Get current user profile**

```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Cookie: next-auth.session-token=..."
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "clh1234567...",
    "email": "user@example.com",
    "name": "John Doe",
    "image": "https://example.com/avatar.jpg",
    "role": "admin",
    "isActive": true,
    "emailVerified": null,
    "lastLogin": "2024-12-06T10:30:00.000Z",
    "createdAt": "2024-12-01T08:00:00.000Z",
    "tenant": {
      "id": "tenant_123...",
      "name": "My Store",
      "shopifyShopDomain": "mystore.myshopify.com"
    }
  }
}
```

**Errors:**
- 401: Not authenticated
- 500: Server error

---

### PUT /api/auth/profile
**Update user profile**

```bash
curl -X PUT http://localhost:3000/api/auth/profile \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=..." \
  -d '{
    "name": "John Doe",
    "image": "https://example.com/avatar.jpg"
  }'
```

**Request Body:**
```json
{
  "name": "John Doe",
  "image": "https://example.com/avatar.jpg"
}
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "clh1234567...",
    "email": "user@example.com",
    "name": "John Doe",
    "image": "https://example.com/avatar.jpg",
    "role": "admin"
  }
}
```

**Errors:**
- 400: Invalid input
- 401: Not authenticated
- 500: Server error

---

## Tenant Endpoints

### POST /api/tenants/create
**Create a new tenant (Shopify store)**

```bash
curl -X POST http://localhost:3000/api/tenants/create \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=..." \
  -d '{
    "tenantName": "My Store",
    "shopifyShopDomain": "mystore.myshopify.com",
    "shopifyAccessToken": "shppa_abc123def456..."
  }'
```

**Request Body:**
```json
{
  "tenantName": "My Store",
  "shopifyShopDomain": "mystore.myshopify.com",
  "shopifyAccessToken": "shppa_abc123def456ghi789"
}
```

**Response (201):**
```json
{
  "success": true,
  "tenantId": "tenant_123...",
  "tenantName": "My Store",
  "message": "Tenant created successfully"
}
```

**Validation Rules:**
- tenantName: Required, non-empty string
- shopifyShopDomain: Must match pattern `*.myshopify.com`
- shopifyAccessToken: Min 20 chars, must start with `shppa_`

**Errors:**
- 400: Validation failed / Domain already exists
- 401: Not authenticated
- 500: Server error

---

### GET /api/tenants/list
**List all user's tenants**

```bash
curl -X GET http://localhost:3000/api/tenants/list \
  -H "Cookie: next-auth.session-token=..."
```

**Response (200):**
```json
{
  "success": true,
  "tenants": [
    {
      "id": "tenant_123...",
      "name": "My Store",
      "email": "user@example.com",
      "shopifyShopDomain": "mystore.myshopify.com",
      "createdAt": "2024-12-06T10:00:00.000Z",
      "updatedAt": "2024-12-06T10:00:00.000Z",
      "users": [
        {
          "id": "user_123...",
          "email": "user@example.com",
          "role": "admin"
        }
      ]
    }
  ],
  "count": 1
}
```

**Errors:**
- 401: Not authenticated
- 500: Server error

---

### GET /api/tenants/current
**Get current tenant details**

```bash
curl -X GET "http://localhost:3000/api/tenants/current?tenantId=tenant_123..." \
  -H "Cookie: next-auth.session-token=..."
```

**Query Parameters:**
- `tenantId` (optional): Specify tenant. Uses session default if not provided.

**Response (200):**
```json
{
  "success": true,
  "tenant": {
    "id": "tenant_123...",
    "name": "My Store",
    "email": "user@example.com",
    "shopifyShopDomain": "mystore.myshopify.com",
    "shopifyAccessToken": "shppa_...",
    "createdAt": "2024-12-06T10:00:00.000Z",
    "updatedAt": "2024-12-06T10:00:00.000Z"
  }
}
```

**Errors:**
- 400: No tenant specified / Access denied
- 401: Not authenticated
- 404: Tenant not found
- 500: Server error

---

### PUT /api/tenants/update
**Update tenant details**

```bash
curl -X PUT "http://localhost:3000/api/tenants/update?tenantId=tenant_123..." \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=..." \
  -d '{
    "name": "Updated Store Name",
    "shopifyShopDomain": "updatedstore.myshopify.com",
    "shopifyAccessToken": "shppa_newtoken..."
  }'
```

**Request Body:**
```json
{
  "name": "Updated Store Name",
  "shopifyShopDomain": "updatedstore.myshopify.com",
  "shopifyAccessToken": "shppa_newtoken..."
}
```

All fields are optional - only include fields to update.

**Response (200):**
```json
{
  "success": true,
  "tenant": {
    "id": "tenant_123...",
    "name": "Updated Store Name",
    "email": "user@example.com",
    "shopifyShopDomain": "updatedstore.myshopify.com",
    "shopifyAccessToken": "shppa_newtoken...",
    "createdAt": "2024-12-06T10:00:00.000Z",
    "updatedAt": "2024-12-06T10:15:00.000Z"
  }
}
```

**Errors:**
- 400: Validation failed / Domain already taken
- 401: Not authenticated / Access denied
- 500: Server error

---

## Session Utilities (Server-Side)

### getCurrentSession()
**Get current server session**

```typescript
import { getCurrentSession } from '@/lib/session';

const session = await getCurrentSession();
// Returns: { user: { id, email, tenantId, ... }, expires }
```

---

### getCurrentTenant(override?: string)
**Get current tenant with validation**

```typescript
import { getCurrentTenant } from '@/lib/session';

// Use session's default tenant
const tenant = await getCurrentTenant();

// Override with specific tenant
const specificTenant = await getCurrentTenant('tenant_123...');
```

**Throws:**
- ValidationError: Not authenticated / No tenant / Access denied
- Returns: Full tenant object with validation

---

### validateTenantAccess(tenantId: string)
**Check if user can access a tenant**

```typescript
import { validateTenantAccess } from '@/lib/session';

const hasAccess = await validateTenantAccess('tenant_123...');
// Returns: boolean
```

---

### getCurrentUserTenants()
**Get all user's tenants**

```typescript
import { getCurrentUserTenants } from '@/lib/session';

const tenants = await getCurrentUserTenants();
// Returns: Array of tenants with id, name, shopifyShopDomain, createdAt
```

---

## Frontend Hooks & Functions

### useSession()
**React hook for client-side session**

```typescript
import { useSession, signIn, signOut } from 'next-auth/react';

export function MyComponent() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <div>Loading...</div>;
  if (status === 'unauthenticated') return <div>Not signed in</div>;

  return <div>Welcome {session?.user?.email}</div>;
}
```

---

### signIn()
**Sign in user**

```typescript
import { signIn } from 'next-auth/react';

const result = await signIn('credentials', {
  email: 'user@example.com',
  password: 'password',
  redirect: false,
});

if (result?.ok) {
  router.push('/onboarding');
}
```

---

### signOut()
**Sign out user**

```typescript
import { signOut } from 'next-auth/react';

await signOut({ redirect: true });
```

---

## Pages & Routes

### /login
**User login page**
- Email + password form
- Redirects to /onboarding on success
- NextAuth credentials provider

### /signup
**User registration page**
- Email + password form
- Auto-signin after signup
- Redirects to /onboarding

### /onboarding
**Tenant setup page**
- Protected by NextAuth
- Tenant name field
- Shopify domain field
- Shopify access token field
- Creates tenant and associates user

### /dashboard
**Main dashboard (placeholder)**
- Protected by NextAuth
- Uses getCurrentTenant() for tenant context

---

## Middleware

Updated middleware protects routes:
- Protected: `/dashboard/*`, `/onboarding`, `/api/tenants/*`
- Public: `/login`, `/signup`
- Redirects unauthenticated users to login

---

## Environment Variables

```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_key_here

# Database
DATABASE_URL=postgresql://...

# Shopify (for future integration)
SHOPIFY_API_KEY=...
SHOPIFY_API_SECRET=...
```

Generate a secure NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

---

## Error Handling

All API endpoints return consistent error format:

```json
{
  "error": "Description of error"
}
```

HTTP Status Codes:
- 200: Success
- 201: Created
- 400: Bad request / Validation error
- 401: Unauthorized / Not authenticated
- 404: Not found
- 500: Server error

---

## Security Features

✅ **Password Security**
- Hashed with bcryptjs (10 rounds)
- Minimum 8 characters required
- Never stored in plain text

✅ **Session Security**
- NextAuth handles session tokens
- Secure HTTP-only cookies
- Server-side validation on every request

✅ **Tenant Isolation**
- User must have access to tenant via session
- validateTenantAccess() on every tenant operation
- Cannot access other users' tenants

✅ **Input Validation**
- Zod schemas on all endpoints
- Shopify domain regex validation
- Access token format validation

---

## Testing the Authentication Flow

```bash
# 1. Create account
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"TestPass123"}'

# 2. Create tenant
curl -X POST http://localhost:3000/api/tenants/create \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=..." \
  -d '{
    "tenantName":"Test Store",
    "shopifyShopDomain":"teststore.myshopify.com",
    "shopifyAccessToken":"shppa_test123token..."
  }'

# 3. Get tenant details
curl -X GET http://localhost:3000/api/tenants/current \
  -H "Cookie: next-auth.session-token=..."

# 4. Get user profile
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Cookie: next-auth.session-token=..."
```

---

## Next Steps (STEP 4)

1. **Shopify API Integration**
   - Sync customers from Shopify
   - Sync orders from Shopify
   - Sync products from Shopify

2. **Dashboard Implementation**
   - Display synced data
   - Show analytics
   - Manage integrations

3. **Webhook Handling**
   - Listen to Shopify webhooks
   - Update local data in real-time

4. **Admin Panel**
   - Manage users per tenant
   - Manage Shopify integrations
   - View sync logs

---

**Documentation Version:** 1.0  
**Last Updated:** December 2024  
**Status:** Complete
