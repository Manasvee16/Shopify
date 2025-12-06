# Shopify Data Ingestion & Insights Service

A production-ready multi-tenant SaaS platform for connecting Shopify stores, syncing customer & order data, and providing actionable business intelligence dashboards.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Key Assumptions](#key-assumptions)
3. [Database Schema](#database-schema)
4. [API Reference](#api-reference)
5. [Authentication](#authentication)
6. [Deployment](#deployment)
7. [Next Steps](#next-steps)

---

## Architecture Overview

### Technology Stack

- **Frontend**: Next.js 14 (React 18) with TypeScript, Tailwind CSS, Recharts for analytics
- **Backend**: Next.js API Routes (serverless)
- **Database**: PostgreSQL with tenant isolation via `tenant_id`
- **Authentication**: JWT tokens with bcrypt password hashing
- **Shopify Integration**: Official Shopify REST API with OAuth 2.0
- **Data Sync**: Webhooks + cron jobs (every 6 hours)
- **Deployment**: Vercel (frontend/API) + Supabase/Railway (database)

### Multi-Tenancy Design

- **Tenant Isolation**: All tables include `tenant_id` for row-level security
- **Data Privacy**: Each tenant only sees their own data via JWT token verification
- **Scalability**: Horizontal scaling via serverless functions

### Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    User Dashboard                            │
│            (Next.js React Client - Vercel)                  │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST
                     ▼
┌─────────────────────────────────────────────────────────────┐
│               Next.js API Routes (Vercel)                    │
│  ┌─────────────┬─────────────┬──────────────────────┐       │
│  │   Auth      │  Analytics  │  Sync & Webhooks     │       │
│  │  Endpoints  │  Endpoints  │    Endpoints         │       │
│  └─────────────┴─────────────┴──────────────────────┘       │
└────────────────────┬────────────────────────────────────────┘
                     │ SQL
                     ▼
┌─────────────────────────────────────────────────────────────┐
│       PostgreSQL (Supabase/Railway/PlanetScale)             │
│  ┌──────────┬──────────┬────────┬──────────────────┐        │
│  │ Tenants  │  Users   │ Customers│ Orders/Products │        │
│  │ & Sync   │ & Auth   │  Data   │  & Analytics    │        │
│  └──────────┴──────────┴────────┴──────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                     ▲
                     │ REST API
                     │ (OAuth + Webhooks)
                     │
        ┌────────────┴──────────────┐
        │                           │
        ▼                           ▼
   ┌─────────────┐         ┌──────────────┐
   │ Shopify     │         │ Shopify      │
   │ Stores      │         │ Webhooks     │
   │ (REST API)  │         │              │
   └─────────────┘         └──────────────┘
```

---

## Key Assumptions

1. **Single Store per Tenant**: Each tenant (organization) connects one primary Shopify store
   - Future: Support multiple stores per tenant with store-level namespacing

2. **Data Retention**: All synced data is kept indefinitely
   - Dashboard shows last 7 days by default, but all historical data is preserved
   - Implement TTL/archive policies as needed

3. **Real-time vs Eventual Consistency**:
   - Webhooks provide near real-time updates (seconds)
   - Cron jobs sync every 6 hours for resilience
   - Dashboard may show data up to 6 hours old if webhooks fail

4. **Authentication**:
   - Email/password for dashboard login (self-registration)
   - Shopify OAuth for store connection
   - JWT tokens expire after 7 days

5. **Security**:
   - All data encrypted at rest in Postgres
   - HTTPS required for all traffic (Vercel)
   - Rate limiting implemented at Shopify API client
   - Webhook signatures verified using HMAC-SHA256

6. **Quota/Scaling**:
   - Shopify API: 2 requests/second limit (built-in backoff)
   - Database: Indexed queries for optimal performance
   - Serverless: Auto-scales to handle spikes

7. **Custom Events**: Not yet implemented
   - Future: Allow tenants to define custom tracking events

---

## Database Schema

### Tables

#### `tenants`
```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  shopify_store_url VARCHAR(255),       -- e.g., mystore.myshopify.com
  shopify_api_key VARCHAR(255),         -- OAuth access token
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  email VARCHAR(255),
  password_hash VARCHAR(255),           -- bcryptjs hash
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(tenant_id, email)
);
```

#### `customers`
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  shopify_customer_id BIGINT,           -- Shopify's ID
  email VARCHAR(255),
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  phone VARCHAR(20),
  total_spent DECIMAL(12, 2),
  orders_count INTEGER,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(tenant_id, shopify_customer_id),
  INDEX: tenant_id, email
);
```

#### `orders`
```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  customer_id UUID REFERENCES customers(id),
  shopify_order_id BIGINT,
  order_number VARCHAR(50),
  total_price DECIMAL(12, 2),
  subtotal_price DECIMAL(12, 2),
  total_tax DECIMAL(12, 2),
  total_shipping DECIMAL(12, 2),
  currency VARCHAR(10),
  status VARCHAR(50),                   -- pending, confirmed, etc.
  financial_status VARCHAR(50),         -- authorized, paid, refunded, etc.
  fulfillment_status VARCHAR(50),       -- unshipped, shipped, delivered, etc.
  order_date TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(tenant_id, shopify_order_id),
  INDEX: tenant_id, customer_id, order_date
);
```

#### `order_items`
```sql
CREATE TABLE order_items (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  product_id UUID REFERENCES products(id),
  shopify_product_id BIGINT,
  shopify_variant_id BIGINT,
  title VARCHAR(255),
  quantity INTEGER,
  price DECIMAL(12, 2),
  sku VARCHAR(255),
  created_at TIMESTAMP,
  INDEX: order_id
);
```

#### `products`
```sql
CREATE TABLE products (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  shopify_product_id BIGINT,
  title VARCHAR(255),
  description TEXT,
  vendor VARCHAR(255),
  status VARCHAR(50),                   -- active, archived, draft
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(tenant_id, shopify_product_id),
  INDEX: tenant_id
);
```

#### `sync_logs`
```sql
CREATE TABLE sync_logs (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  entity_type VARCHAR(50),              -- customers, orders, products
  status VARCHAR(50),                   -- in_progress, completed, failed
  records_synced INTEGER,
  error_message TEXT,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP,
  INDEX: tenant_id, created_at
);
```

#### `webhooks`
```sql
CREATE TABLE webhooks (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  shopify_webhook_id BIGINT,
  topic VARCHAR(100),                   -- orders/created, customers/update, etc.
  status VARCHAR(50),                   -- active, failed, disabled
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  INDEX: tenant_id
);
```

---

## API Reference

### Authentication

All endpoints require JWT token in `Authorization: Bearer <token>` header (except auth endpoints).

#### POST `/api/auth/signup`
Create new account and tenant.

**Request**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response** (200):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "tenantId": "tenant-id-uuid"
  }
}
```

#### POST `/api/auth/login`
Log in to existing account.

**Request**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response** (200):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "email": "user@example.com",
    "tenantId": "tenant-id-uuid"
  }
}
```

### Store Management

#### GET `/api/tenants/current`
Get current tenant details. **Requires auth**.

**Response** (200):
```json
{
  "id": "tenant-id-uuid",
  "name": "My Store",
  "email": "store@example.com",
  "shopify_store_url": "mystore.myshopify.com"
}
```

#### GET `/api/auth/shopify?shop=mystore.myshopify.com`
Initiate Shopify OAuth flow.

**Response** (200):
```json
{
  "authUrl": "https://mystore.myshopify.com/admin/oauth/authorize?client_id=..."
}
```

#### GET `/api/auth/shopify/callback?code=...&shop=...&state=...`
Shopify OAuth callback. Exchanges code for access token and redirects to dashboard with session.

### Analytics & Dashboard

#### GET `/api/analytics/dashboard`
Get dashboard metrics and analytics. **Requires auth**.

**Response** (200):
```json
{
  "totalCustomers": 1523,
  "totalOrders": 4821,
  "totalRevenue": 156923.50,
  "ordersLastWeek": [
    { "date": "2025-01-01", "orders": 45 },
    { "date": "2025-01-02", "orders": 52 }
  ],
  "topCustomers": [
    {
      "id": "cust-uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "orders": 23,
      "totalSpent": 5234.50
    }
  ]
}
```

### Data Sync

#### POST `/api/sync/trigger`
Manually trigger data sync from Shopify. **Requires auth**.

**Response** (200):
```json
{
  "success": true,
  "message": "Data sync initiated"
}
```

### Webhooks

#### POST `/api/webhooks/shopify`
Shopify webhook endpoint. Verifies HMAC signature and syncs data.

**Headers**:
```
x-shopify-hmac-sha256: ...
x-shopify-topic: orders/create
x-shopify-shop-api-url: https://mystore.myshopify.com/admin/api/2024-01
```

---

## Authentication

### JWT Tokens

- **Algorithm**: HS256 (HMAC-SHA256)
- **Expiration**: 7 days
- **Payload**:
```json
{
  "userId": "user-uuid",
  "tenantId": "tenant-uuid",
  "email": "user@example.com"
}
```

### Password Security

- **Hashing**: bcryptjs with 10 salt rounds
- **Verification**: Timing-safe comparison
- **Storage**: Never store plaintext; only hash stored in DB

### Shopify OAuth

- **Scopes**:
  - `read_customers` - Access customer data
  - `read_orders` - Access order data
  - `read_products` - Access product data
  - `write_webhooks` - Register webhooks
  - `read_webhooks` - List webhooks

- **Access Token**: Stored encrypted in `tenants.shopify_api_key`
- **Refresh**: Tokens don't expire in Shopify unless revoked

---

## Deployment

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 13+
- Vercel account
- Shopify App registered

### Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```bash
# Database (get from Supabase/Railway)
DATABASE_URL=postgresql://...

# Shopify OAuth
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_REDIRECT_URI=https://yourdomain.com/api/auth/shopify/callback

# JWT
JWT_SECRET=generate_random_secret

# App
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NODE_ENV=production
```

### Local Development

1. **Install dependencies**:
```bash
npm install
```

2. **Set up Postgres**:
```bash
# Using Docker (recommended)
docker run --name shopify-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=shopify_insights \
  -p 5432:5432 \
  postgres:15
```

3. **Run migrations**:
```bash
npm run db:migrate
npm run db:seed  # Optional: add demo data
```

4. **Start dev server**:
```bash
npm run dev
# Open http://localhost:3000
```

### Production Deployment

#### Option 1: Vercel + Supabase

1. **Create Supabase project**: https://supabase.com
   - Copy `DATABASE_URL` from project settings

2. **Create Shopify app**: https://shopify.dev/apps
   - Get API key and secret
   - Set redirect URI to `https://yourdomain.vercel.app/api/auth/shopify/callback`

3. **Deploy to Vercel**:
   - Push code to GitHub
   - Connect repository to Vercel
   - Add environment variables in Vercel dashboard
   - Click "Deploy"

4. **Run migrations in production**:
```bash
# After deployment, run migrations against production DB
NEXT_PUBLIC_APP_URL=https://yourdomain.vercel.app node scripts/migrate.js
```

#### Option 2: Vercel + Railway

1. **Create Railway project**: https://railway.app
   - Add PostgreSQL plugin
   - Copy connection string

2. **Follow same Shopify/Vercel setup as above**

### Scheduled Jobs

- **Cron**: Every 6 hours, syncs all customer/order/product data
- **Location**: Triggered via `/api/sync/trigger` (can be called by external scheduler)
- **Alternative**: Use Vercel Cron Functions (v14.2+) or external service (EasyCron, ncrontab)

```typescript
// Example: Vercel Cron Function (next.config.js needed)
export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  await syncAllTenants();
  return new Response('OK');
}
```

---

## Next Steps

### Phase 2: Enhanced Features

- [ ] **Multi-Store Support**: Allow one tenant to manage multiple Shopify stores
- [ ] **Custom Events**: Tenants define custom tracking events beyond Shopify data
- [ ] **Export/CSV**: Download analytics as CSV/Excel
- [ ] **Custom Webhooks**: Tenant-defined webhooks to external systems
- [ ] **Advanced Filters**: Date range, status filters on dashboard
- [ ] **Predictive Analytics**: ML-based churn prediction, LTV forecasting

### Phase 3: Enterprise

- [ ] **Role-Based Access Control (RBAC)**: Admin, Analyst, Viewer roles
- [ ] **Audit Logs**: Track who accessed/modified what
- [ ] **Data Warehouse**: Archive to BigQuery/Snowflake for advanced analytics
- [ ] **API Stability**: Full REST API for external integrations
- [ ] **White-labeling**: Custom branding per tenant
- [ ] **SLA/Uptime**: 99.9% availability, SLA dashboard

### Phase 4: Performance

- [ ] **Caching**: Redis for frequently accessed analytics
- [ ] **Incremental Sync**: Only sync changed records (cursor-based)
- [ ] **Compression**: Archive old sync logs
- [ ] **Query Optimization**: Materialized views for fast aggregations
- [ ] **CDN**: Distribute static assets globally

### Phase 5: Integrations

- [ ] **Slack Bot**: Notifications for high-value orders
- [ ] **Zapier/Make**: Trigger external workflows
- [ ] **Data Warehouse**: Sync to Segment, Fivetran
- [ ] **BI Tools**: Connect to Tableau, Looker
- [ ] **Accounting**: Sync orders to QuickBooks

---

## Troubleshooting

### "No Shopify access token found"

**Cause**: Tenant hasn't connected Shopify store yet.

**Fix**: Guide user to `/api/auth/shopify?shop=mystore.myshopify.com`

### "Webhook signature invalid"

**Cause**: `SHOPIFY_API_SECRET` mismatch or webhook replayed.

**Fix**: Ensure secret matches in Shopify app settings. Webhooks are one-time use.

### "Database connection timeout"

**Cause**: Connection pool exhausted or network issue.

**Fix**: Check `DATABASE_URL`, verify Postgres is running, increase pool size in `lib/db.ts`

### "Sync data appears stale"

**Cause**: Cron job failed silently or webhooks not registered.

**Fix**: Check `sync_logs` table for errors. Manually trigger sync. Register webhooks in Shopify admin.

---

## Security Considerations

1. **Data at Rest**: Enable PostgreSQL encryption (Supabase enables by default)
2. **Data in Transit**: HTTPS only (enforced by Vercel)
3. **API Keys**: Use environment variables, never commit secrets
4. **CORS**: Restrict to known domains
5. **Rate Limiting**: Implement per-user rate limits on API
6. **SQL Injection**: Use parameterized queries (always used in this codebase)
7. **XSS**: Next.js auto-escapes, Recharts sanitizes
8. **CSRF**: Add CSRF tokens if implementing non-GET form submissions
9. **OAuth Scope**: Only request necessary Shopify scopes
10. **Audit Logs**: Log all auth events and data exports

---

## Support & Contributing

For issues or contributions:
- Create an issue in GitHub
- Include logs from `sync_logs` table
- Share error messages (without sensitive data)

---

**Last Updated**: January 2025
