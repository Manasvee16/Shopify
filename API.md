# API Testing & Integration Guide

## cURL Examples

### 1. Authentication

#### Sign Up
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": {
#     "id": "123e4567-e89b-12d3-a456-426614174000",
#     "email": "user@example.com",
#     "tenantId": "tenant-uuid"
#   }
# }
```

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### 2. Shopify Integration

#### Initiate OAuth Flow
```bash
curl -X GET "http://localhost:3000/api/auth/shopify?shop=mystore.myshopify.com"

# Response:
# {
#   "authUrl": "https://mystore.myshopify.com/admin/oauth/authorize?client_id=..."
# }

# Then visit authUrl in browser to authorize
```

#### Get Current Tenant
```bash
# Save token from signup/login response
TOKEN="your_jwt_token_here"

curl -X GET http://localhost:3000/api/tenants/current \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "id": "tenant-uuid",
#   "name": "My Store",
#   "email": "store@example.com",
#   "shopify_store_url": "mystore.myshopify.com"
# }
```

### 3. Analytics

#### Get Dashboard Data
```bash
TOKEN="your_jwt_token_here"

curl -X GET http://localhost:3000/api/analytics/dashboard \
  -H "Authorization: Bearer $TOKEN"

# Response:
# {
#   "totalCustomers": 1523,
#   "totalOrders": 4821,
#   "totalRevenue": 156923.50,
#   "ordersLastWeek": [...],
#   "topCustomers": [...]
# }
```

### 4. Data Sync

#### Trigger Manual Sync
```bash
TOKEN="your_jwt_token_here"

curl -X POST http://localhost:3000/api/sync/trigger \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"

# Response:
# {
#   "success": true,
#   "message": "Data sync initiated"
# }
```

#### Check Sync Status
```bash
# Query database
psql $DATABASE_URL

SELECT * FROM sync_logs 
WHERE tenant_id = 'your-tenant-id' 
ORDER BY created_at DESC 
LIMIT 5;
```

---

## Postman Collection

### Setup

1. **Download Postman**: https://www.postman.com/downloads/
2. **Create Environment**:
   - Click **Environments** → **+**
   - Add variables:
     ```json
     {
       "BASE_URL": "http://localhost:3000",
       "TOKEN": "",
       "SHOP_URL": "mystore.myshopify.com"
     }
     ```

3. **Import Collection**: Save as `shopify-insights.postman_collection.json`

### Collection JSON

```json
{
  "info": {
    "name": "Shopify Insights API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Sign Up",
          "request": {
            "method": "POST",
            "header": [{"key": "Content-Type", "value": "application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\"email\": \"test@example.com\", \"password\": \"TestPass123!\"}"
            },
            "url": {"raw": "{{BASE_URL}}/api/auth/signup", "host": ["{{BASE_URL}}"], "path": ["api", "auth", "signup"]}
          }
        },
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "header": [{"key": "Content-Type", "value": "application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\"email\": \"test@example.com\", \"password\": \"TestPass123!\"}"
            },
            "url": {"raw": "{{BASE_URL}}/api/auth/login", "host": ["{{BASE_URL}}"], "path": ["api", "auth", "login"]}
          }
        }
      ]
    },
    {
      "name": "Analytics",
      "item": [
        {
          "name": "Get Dashboard",
          "request": {
            "method": "GET",
            "header": [{"key": "Authorization", "value": "Bearer {{TOKEN}}"}],
            "url": {"raw": "{{BASE_URL}}/api/analytics/dashboard", "host": ["{{BASE_URL}}"], "path": ["api", "analytics", "dashboard"]}
          }
        }
      ]
    },
    {
      "name": "Sync",
      "item": [
        {
          "name": "Trigger Sync",
          "request": {
            "method": "POST",
            "header": [{"key": "Authorization", "value": "Bearer {{TOKEN}}"}],
            "url": {"raw": "{{BASE_URL}}/api/sync/trigger", "host": ["{{BASE_URL}}"], "path": ["api", "sync", "trigger"]}
          }
        }
      ]
    }
  ]
}
```

---

## JavaScript/TypeScript SDK Examples

### Create Client

```typescript
// client/shopify-api.ts

const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export class ShopifyInsightsClient {
  private token: string | null = null;

  constructor(token?: string) {
    this.token = token || localStorage.getItem('token');
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async signup(email: string, password: string) {
    return this.request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async login(email: string, password: string) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  // Analytics
  async getDashboard() {
    return this.request('/api/analytics/dashboard');
  }

  // Sync
  async triggerSync() {
    return this.request('/api/sync/trigger', { method: 'POST' });
  }

  // Tenant
  async getCurrentTenant() {
    return this.request('/api/tenants/current');
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }
}
```

### Usage in React

```typescript
// app/dashboard/page.tsx

import { useEffect, useState } from 'react';
import { ShopifyInsightsClient } from '@/client/shopify-api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = new ShopifyInsightsClient();

    client.getDashboard()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>Dashboard</h1>
      {data && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </div>
  );
}
```

---

## Testing Webhooks Locally

### Using ngrok

```bash
# Install ngrok
brew install ngrok  # macOS
# or download from https://ngrok.com

# Start tunnel
ngrok http 3000

# Will output something like:
# Forwarding: https://abc123.ngrok.io -> http://localhost:3000
```

### Configure in Shopify

1. Go to Shopify Admin → Apps → Shopify Insights
2. Under Webhooks, set URL: `https://abc123.ngrok.io/api/webhooks/shopify`
3. Trigger test webhook

### Verify Receipt

```bash
# Check logs
tail -f ~/.ngrok.log

# Or check database
psql $DATABASE_URL
SELECT * FROM sync_logs WHERE created_at > NOW() - INTERVAL '5 minutes';
```

---

## Performance Testing

### Load Testing with k6

```javascript
// k6-load-test.js
import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = 'http://localhost:3000';
let TOKEN = '';

export const options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  // 1. Sign up
  const signupRes = http.post(`${BASE_URL}/api/auth/signup`, {
    email: `user${Math.random()}@example.com`,
    password: 'Test123!',
  });

  check(signupRes, {
    'signup status is 200': (r) => r.status === 200,
  });

  if (signupRes.status === 200) {
    TOKEN = signupRes.json('token');

    // 2. Get dashboard
    const dashRes = http.get(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${TOKEN}` },
    });

    check(dashRes, {
      'dashboard status is 200': (r) => r.status === 200,
    });
  }
}
```

### Run Test

```bash
# Install k6
brew install k6

# Run
k6 run k6-load-test.js
```

---

## Debugging

### Enable Query Logging

```typescript
// lib/db.ts - modify query function

export async function query(text: string, params?: any[]) {
  const start = Date.now();
  console.log('📊 Query:', text);
  console.log('📋 Params:', params);

  try {
    const res = await pool.query(text, params);
    console.log(`✅ Complete in ${Date.now() - start}ms, ${res.rowCount} rows`);
    return res;
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}
```

### Check API Logs

**Vercel Dashboard**:
- Go to project → Deployments → Click deployment → View logs

**Local Development**:
- Check console output from `npm run dev`
- Check browser DevTools Network tab

### Common Response Codes

| Code | Meaning | Fix |
|------|---------|-----|
| 200 | Success | ✅ No action needed |
| 400 | Bad request | Check JSON format, required fields |
| 401 | Unauthorized | Add valid Bearer token |
| 404 | Not found | Check URL path |
| 422 | Unprocessable | Validate input data |
| 500 | Server error | Check logs, verify DB connection |

---

## Best Practices

1. **Always validate JWT before processing**: ✅ Done in all routes
2. **Use parameterized queries**: ✅ All queries use `$1, $2` format
3. **Log important events**: ✅ Add to `sync_logs` table
4. **Implement rate limiting**: 🔄 Future enhancement
5. **Cache frequently accessed data**: 🔄 Future enhancement
6. **Monitor error rates**: ✅ Check `sync_logs` for failures
