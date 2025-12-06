# STEP 5: DATA INGESTION API

## Overview

STEP 5 implements comprehensive data ingestion endpoints that allow authenticated users to synchronize their Shopify store data (customers, products, orders) into the database. All endpoints include strict multi-tenant validation to ensure users can only access their own tenant's data.

**Status**: ✅ Complete

## Endpoints

### 1. Full Sync - Comprehensive Data Ingestion

**Route**: `POST /api/ingest/:tenantId/full-sync`

Synchronizes all customer, product, and order data from Shopify to the database in parallel.

#### Request

```bash
curl -X POST http://localhost:3000/api/ingest/tenant-123/full-sync \
  -H "Authorization: Bearer <session-token>" \
  -H "Content-Type: application/json"
```

#### Response (Success - 200)

```json
{
  "success": true,
  "message": "Full data ingestion completed",
  "timestamp": "2025-12-06T10:30:45.123Z",
  "duration_ms": 15234,
  "counts": {
    "customersSynced": 250,
    "customersFailed": 2,
    "productsSynced": 1500,
    "productsFailed": 5,
    "ordersSynced": 3200,
    "ordersFailed": 8
  },
  "details": {
    "customers": {
      "success": 250,
      "failed": 2,
      "error": null
    },
    "products": {
      "success": 1500,
      "failed": 5,
      "error": null
    },
    "orders": {
      "success": 3200,
      "failed": 8,
      "error": null
    }
  }
}
```

#### Response Errors

**401 Unauthorized**
```json
{
  "error": "Unauthorized - No valid session"
}
```

**403 Forbidden** (User doesn't belong to tenant)
```json
{
  "error": "Forbidden - No access to this tenant"
}
```

**400 Bad Request** (Credentials not configured)
```json
{
  "error": "Shopify credentials not configured for this tenant"
}
```

**404 Not Found**
```json
{
  "error": "Tenant not found"
}
```

**500 Server Error**
```json
{
  "success": false,
  "error": "Error message describing what went wrong",
  "timestamp": "2025-12-06T10:30:45.123Z"
}
```

---

### 2. Customers Sync Only

**Route**: `POST /api/ingest/:tenantId/customers`

Synchronizes only customer data from Shopify.

#### Request

```bash
curl -X POST http://localhost:3000/api/ingest/tenant-123/customers \
  -H "Authorization: Bearer <session-token>"
```

#### Response (Success - 200)

```json
{
  "success": true,
  "message": "Customer sync completed",
  "timestamp": "2025-12-06T10:30:45.123Z",
  "duration_ms": 3421,
  "counts": {
    "customersSynced": 250,
    "customersFailed": 2
  },
  "details": {
    "success": 250,
    "failed": 2,
    "error": null
  }
}
```

---

### 3. Products Sync Only

**Route**: `POST /api/ingest/:tenantId/products`

Synchronizes only product data from Shopify.

#### Request

```bash
curl -X POST http://localhost:3000/api/ingest/tenant-123/products \
  -H "Authorization: Bearer <session-token>"
```

#### Response (Success - 200)

```json
{
  "success": true,
  "message": "Product sync completed",
  "timestamp": "2025-12-06T10:30:45.123Z",
  "duration_ms": 5234,
  "counts": {
    "productsSynced": 1500,
    "productsFailed": 5
  },
  "details": {
    "success": 1500,
    "failed": 5,
    "error": null
  }
}
```

---

### 4. Orders Sync Only

**Route**: `POST /api/ingest/:tenantId/orders`

Synchronizes only order data from Shopify (including line items).

#### Request

```bash
curl -X POST http://localhost:3000/api/ingest/tenant-123/orders \
  -H "Authorization: Bearer <session-token>"
```

#### Response (Success - 200)

```json
{
  "success": true,
  "message": "Order sync completed",
  "timestamp": "2025-12-06T10:30:45.123Z",
  "duration_ms": 8456,
  "counts": {
    "ordersSynced": 3200,
    "ordersFailed": 8
  },
  "details": {
    "success": 3200,
    "failed": 8,
    "error": null
  }
}
```

---

## Data Flow

### Full Sync Flow

```
User Request
    ↓
[1] Session Authentication
    - Verify user has valid session
    - Extract user ID from token
    ↓
[2] Tenant Ownership Validation
    - Query database: Does user belong to :tenantId?
    - Prevent cross-tenant access
    ↓
[3] Load Tenant Credentials
    - Fetch tenant from DB
    - Retrieve Shopify domain and access token
    ↓
[4] Create Shopify Client
    - Initialize API client with credentials
    - Set up axios instance with auth headers
    ↓
[5] Parallel Sync
    ├─→ syncCustomers()
    │   ├─ Fetch from Shopify API
    │   ├─ Normalize data
    │   └─ Upsert to DB
    │
    ├─→ syncProducts()
    │   ├─ Fetch from Shopify API
    │   ├─ Normalize data
    │   └─ Upsert to DB
    │
    └─→ syncOrders()
        ├─ Fetch from Shopify API
        ├─ Normalize data
        └─ Upsert to DB (including line items)
    ↓
[6] Aggregate Results
    - Combine counts from all syncs
    - Calculate duration
    ↓
Response with Summary
```

---

## Multi-Tenancy & Security

### Tenant Ownership Validation

Every endpoint enforces strict tenant ownership validation:

```typescript
async function validateTenantAccess(
  userId: string,
  tenantId: string
): Promise<boolean> {
  const userTenant = await prisma.user.findFirst({
    where: {
      id: userId,
      tenants: {
        some: {
          id: tenantId,
        },
      },
    },
  });

  return !!userTenant;
}
```

**Guarantees**:
- ✅ User can only sync their own tenant's data
- ✅ User cannot access another user's tenant
- ✅ Cross-tenant access attempts return 403 Forbidden
- ✅ Database queries automatically filtered by tenantId

### Data Isolation

All sync operations automatically isolate data:

```typescript
// Customer upsert (example)
await prisma.customer.upsert({
  where: {
    shopifyCustomerId_tenantId: {
      shopifyCustomerId: normalized.shopifyCustomerId,
      tenantId,  // ← Tenant isolation
    },
  },
  create: {
    ...normalized,
    tenantId,  // ← Tenant isolation
  },
  update: normalized,
});
```

**Guarantees**:
- ✅ Each tenant's data is completely isolated
- ✅ Upsert operations use composite unique keys
- ✅ No data leakage between tenants
- ✅ Database enforces referential integrity

---

## Data Normalization

### Customer Normalization

Shopify customer data is transformed to match database schema:

```typescript
// Input (Shopify)
{
  "id": 5191919191919,
  "email": "john@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1234567890",
  "total_spent": "299.99",
  "orders_count": 5
}

// Output (Database)
{
  shopifyCustomerId: "5191919191919",
  email: "john@example.com",
  firstName: "John",
  lastName: "Doe",
  phone: "+1234567890",
  totalSpent: "299.99",
  ordersCount: 5,
  tenantId: "tenant-123"
}
```

### Product Normalization

Shopify product data is extracted and normalized:

```typescript
// Input (Shopify)
{
  "id": 8129819280,
  "title": "Example Product",
  "handle": "example-product",
  "vendor": "Vendor Name",
  "product_type": "Type",
  "status": "active",
  "variants": [
    {
      "sku": "SKU-001",
      "price": "29.99"
    }
  ]
}

// Output (Database)
{
  shopifyProductId: "8129819280",
  title: "Example Product",
  handle: "example-product",
  vendor: "Vendor Name",
  productType: "Type",
  status: "active",
  sku: "SKU-001",
  price: 29.99,
  tenantId: "tenant-123"
}
```

### Order Normalization

Shopify order data including line items:

```typescript
// Input (Shopify Order)
{
  "id": 4512819291,
  "order_number": 1001,
  "total_price": "199.99",
  "currency": "USD",
  "status": "fulfilled",
  "financial_status": "paid",
  "created_at": "2025-12-05T10:30:00Z",
  "line_items": [
    {
      "id": 8192819291,
      "product_id": 8129819280,
      "variant_id": 8192819292,
      "title": "Product Variant",
      "quantity": 2,
      "price": "99.99",
      "sku": "SKU-001"
    }
  ]
}

// Output (Database Order)
{
  shopifyOrderId: "4512819291",
  orderNumber: "1001",
  totalPrice: "199.99",
  currency: "USD",
  orderStatus: "fulfilled",
  financialStatus: "paid",
  processedAt: 2025-12-05T10:30:00Z,
  tenantId: "tenant-123"
}

// Output (Database OrderItem)
{
  shopifyProductId: "8129819280",
  shopifyVariantId: "8192819292",
  title: "Product Variant",
  quantity: 2,
  price: "99.99",
  sku: "SKU-001"
}
```

---

## Pagination Handling

All Shopify API calls use cursor-based pagination:

**Pagination Strategy**:
1. Shopify returns Link header with `rel="next"`
2. Client extracts 'after' cursor from link
3. Loop continues until no next link found
4. Default limit: 250 items (Shopify max)

**Example**:
```
Response Header: Link: <https://store.myshopify.com/admin/api/2024-01/customers.json?after=eyJkaXJlY3Rpb24iOiJuZXh0IiwibGFzdF9pZCI6NTk...>; rel="next"

→ Extract cursor: eyJkaXJlY3Rpb24iOiJuZXh0IiwibGFzdF9pZCI6NTk...
→ Next request: /customers.json?after=<cursor>&limit=250
```

---

## Error Handling

### Error Recovery Strategy

**Sync Failures are Non-Blocking**:
- If 1 customer fails, remaining customers are still synced
- If 1 product fails, remaining products are still synced
- If 1 order fails, remaining orders are still synced
- Response includes both success and failed counts

**Example**:
```json
{
  "success": true,
  "counts": {
    "customersSynced": 248,
    "customersFailed": 2,  // ← These didn't block the rest
    "productsSynced": 1498,
    "productsFailed": 2
  }
}
```

### HTTP Status Codes

| Status | Meaning | Response |
|--------|---------|----------|
| 200 | Success | Sync completed with counts |
| 400 | Bad Request | Missing credentials or invalid input |
| 401 | Unauthorized | No valid session |
| 403 | Forbidden | User doesn't belong to tenant |
| 404 | Not Found | Tenant doesn't exist |
| 500 | Server Error | Unexpected error during sync |

---

## Usage Examples

### TypeScript/JavaScript Client

```typescript
// Trigger full sync
async function performFullSync(tenantId: string) {
  const response = await fetch(`/api/ingest/${tenantId}/full-sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('Sync failed:', error);
    return;
  }

  const result = await response.json();
  console.log('Sync successful:', result.counts);
  // Output: { customersSynced: 250, productsSynced: 1500, ordersSynced: 3200 }
}

// Trigger customer sync only
async function syncCustomersOnly(tenantId: string) {
  const response = await fetch(`/api/ingest/${tenantId}/customers`, {
    method: 'POST',
  });

  const result = await response.json();
  console.log(`Synced ${result.counts.customersSynced} customers`);
}
```

### Python Client

```python
import requests

def full_sync(tenant_id, session_token):
    url = f"http://localhost:3000/api/ingest/{tenant_id}/full-sync"
    headers = {
        "Authorization": f"Bearer {session_token}",
        "Content-Type": "application/json"
    }
    
    response = requests.post(url, headers=headers)
    result = response.json()
    
    print(f"Customers: {result['counts']['customersSynced']}")
    print(f"Products: {result['counts']['productsSynced']}")
    print(f"Orders: {result['counts']['ordersSynced']}")
```

### React Component

```typescript
import { useState } from 'react';

export function SyncButton({ tenantId }: { tenantId: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function handleSync() {
    setLoading(true);
    try {
      const response = await fetch(`/api/ingest/${tenantId}/full-sync`, {
        method: 'POST',
      });
      const data = await response.json();
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={handleSync} disabled={loading}>
        {loading ? 'Syncing...' : 'Sync Data'}
      </button>
      {result && (
        <div>
          <p>Customers: {result.counts.customersSynced}</p>
          <p>Products: {result.counts.productsSynced}</p>
          <p>Orders: {result.counts.ordersSynced}</p>
          <p>Duration: {result.duration_ms}ms</p>
        </div>
      )}
    </div>
  );
}
```

---

## Files Created/Modified

### New Endpoints
- ✅ `app/api/ingest/[tenantId]/full-sync/route.ts` (Full sync - 130+ lines)
- ✅ `app/api/ingest/[tenantId]/customers/route.ts` (Customer sync - 115+ lines)
- ✅ `app/api/ingest/[tenantId]/products/route.ts` (Product sync - 115+ lines)
- ✅ `app/api/ingest/[tenantId]/orders/route.ts` (Order sync - 115+ lines)

### Supporting Files (Already Created in STEP 4)
- ✅ `lib/shopify/client.ts` (400+ lines)
- ✅ `lib/shopify/sync.ts` (438 lines)

**Total STEP 5 Files**: 4 new endpoints (475+ lines of code)

---

## Security Checklist

- ✅ Authentication required (NextAuth session)
- ✅ Tenant ownership validation
- ✅ Cross-tenant access prevented
- ✅ Credentials securely stored in database
- ✅ No sensitive data in logs
- ✅ HTTPS required in production
- ✅ Rate limiting ready (via nginx/cloudflare)
- ✅ Error messages don't leak information

---

## Performance Considerations

### Parallel Sync
Full sync uses `Promise.all()` to sync customers, products, and orders in parallel:

```typescript
const [customersResult, productsResult, ordersResult] = await Promise.all([
  syncCustomers(shopifyClient, tenantId),
  syncProducts(shopifyClient, tenantId),
  syncOrders(shopifyClient, tenantId),
]);
```

**Timing Example**:
- Sequential: 15s (3s + 5s + 7s)
- Parallel: 7s (max of individual times)

### Database Optimization
- Upsert operations use composite unique keys
- Batch operations where possible
- Indexes on (tenantId, shopifyId) for fast lookups

### Pagination Efficiency
- Cursor-based pagination (not offset)
- Automatic limit: 250 items (Shopify max)
- Minimal memory footprint per page

---

## Testing

### Unit Tests

```typescript
describe('Sync Endpoints', () => {
  test('Should reject unauthorized requests', async () => {
    const response = await fetch('/api/ingest/tenant-123/full-sync', {
      method: 'POST',
    });
    expect(response.status).toBe(401);
  });

  test('Should reject cross-tenant access', async () => {
    // User A tries to sync User B's tenant
    const response = await fetch('/api/ingest/user-b-tenant/full-sync', {
      method: 'POST',
      headers: { 'Cookie': userACookie },
    });
    expect(response.status).toBe(403);
  });

  test('Should sync all data for authorized user', async () => {
    const response = await fetch('/api/ingest/my-tenant/full-sync', {
      method: 'POST',
      headers: { 'Cookie': sessionCookie },
    });
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.counts.customersSynced).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```bash
# Full sync
curl -X POST http://localhost:3000/api/ingest/tenant-id/full-sync \
  -H "Cookie: sessionid=xyz"

# Customer sync
curl -X POST http://localhost:3000/api/ingest/tenant-id/customers \
  -H "Cookie: sessionid=xyz"

# Products sync
curl -X POST http://localhost:3000/api/ingest/tenant-id/products \
  -H "Cookie: sessionid=xyz"

# Orders sync
curl -X POST http://localhost:3000/api/ingest/tenant-id/orders \
  -H "Cookie: sessionid=xyz"
```

---

## Summary

STEP 5 provides a secure, multi-tenant data ingestion layer:

**✅ Completed Features**:
1. Full sync endpoint (customers + products + orders)
2. Partial sync endpoints (individual entity types)
3. Multi-tenant tenant ownership validation
4. Cross-tenant access prevention
5. Comprehensive error handling
6. Response summary with sync counts
7. Parallel sync for performance
8. Data normalization and transformation
9. Database upsert with isolation
10. Secure Shopify credential management

**📊 API Statistics**:
- Total Endpoints: 4
- Total Code: 475+ lines
- Validation Checks: 5 per request
- Error States Handled: 6 HTTP status codes
- Multi-tenancy Level: Complete isolation

**🔒 Security**: All endpoints enforce strict multi-tenant boundaries with session validation and tenant ownership checks.

**⚡ Performance**: Parallel sync reduces latency; cursor-based pagination handles large datasets efficiently.

Ready for STEP 6 – Webhook handling and real-time data synchronization!
