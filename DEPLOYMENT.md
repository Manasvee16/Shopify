# Shopify Insights - Development & Deployment Guide

## Local Development

### Quick Start (5 minutes)

```bash
# 1. Clone repo
git clone <repo-url>
cd shopify-insights

# 2. Install dependencies
npm install

# 3. Setup database
docker run -d --name shopify-db \
  -e POSTGRES_PASSWORD=dev \
  -e POSTGRES_DB=shopify_insights \
  -p 5432:5432 postgres:15

# 4. Configure environment
cat > .env.local << EOF
DATABASE_URL=postgresql://postgres:dev@localhost:5432/shopify_insights
SHOPIFY_API_KEY=your_key
SHOPIFY_API_SECRET=your_secret
SHOPIFY_REDIRECT_URI=http://localhost:3000/api/auth/shopify/callback
JWT_SECRET=$(openssl rand -base64 32)
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
EOF

# 5. Run migrations
npm run db:migrate

# 6. Start dev server
npm run dev
```

Visit http://localhost:3000

### Create Test Account

```bash
# Sign up at http://localhost:3000/signup
# Email: test@example.com
# Password: test123

# Or seed demo data
npm run db:seed
# Login: demo@example.com / demo123
```

---

## Production Deployment (Vercel + Supabase)

### Step 1: Database Setup (5 min)

1. Go to https://supabase.com and sign up
2. Create new project (select closest region)
3. Go to **Settings → Database → Connection String**
4. Copy **URI** (Standard connection string)

### Step 2: Shopify App Setup (10 min)

1. Go to https://shopify.dev/apps and log in
2. **Create app** → Choose deployment model:
   - If testing: **Custom app** (easiest)
   - If public app: **Public app**
3. Set **Admin API scopes**:
   ```
   read_customers
   read_orders
   read_products
   write_webhooks
   read_webhooks
   ```
4. Get **API Key** and **API Secret**
5. Copy to secure location

### Step 3: Deploy to Vercel (5 min)

1. Push code to GitHub (public or private)
2. Go to https://vercel.com/new
3. Select **Import Git Repository** → Choose your repo
4. Set **Environment Variables**:
   ```
   DATABASE_URL = <from Supabase>
   SHOPIFY_API_KEY = <from Shopify app>
   SHOPIFY_API_SECRET = <from Shopify app>
   JWT_SECRET = <run: openssl rand -base64 32>
   NEXT_PUBLIC_APP_URL = https://your-project.vercel.app
   NODE_ENV = production
   ```
5. Click **Deploy**
6. Note your deployment URL

### Step 4: Finalize Shopify Config (5 min)

1. In Shopify app settings:
   - Set **Redirect URI**: `https://your-project.vercel.app/api/auth/shopify/callback`
   - Set **Webhook endpoint**: `https://your-project.vercel.app/api/webhooks/shopify`
2. Save settings

### Step 5: Run Migrations (2 min)

**Option A: Via Vercel CLI**
```bash
npm i -g vercel
vercel env pull
npm run db:migrate
```

**Option B: Via Supabase dashboard**
- Go to **SQL Editor** in Supabase
- Run migration script from `lib/db-schema.ts`

---

## Monitoring & Maintenance

### Check Sync Status

```sql
-- In Supabase SQL Editor
SELECT tenant_id, entity_type, status, records_synced, error_message, completed_at
FROM sync_logs
WHERE created_at > NOW() - INTERVAL '1 day'
ORDER BY created_at DESC;
```

### View Active Users

```sql
SELECT COUNT(*) as active_users_today
FROM users
WHERE updated_at > NOW() - INTERVAL '1 day';
```

### Track Sync Errors

```sql
SELECT tenant_id, entity_type, error_message, count(*) as error_count
FROM sync_logs
WHERE status = 'failed'
GROUP BY tenant_id, entity_type, error_message;
```

### Common Issues

**Sync appears stale**
- Check `sync_logs` for errors
- Manually trigger: Click "Sync Data" on dashboard
- Verify webhook in Shopify is registered

**"Shopify connection failed"**
- Verify API keys in environment variables
- Check store URL format: `mystore.myshopify.com` (no https://)
- Ensure API key hasn't been revoked

**Database connection timeout**
- Check `DATABASE_URL` format
- Verify Supabase project is running
- Increase `connectionTimeoutMillis` in `lib/db.ts`

---

## Scaling Considerations

### Current Limits
- Single tenant per store
- 250 records per sync (Shopify pagination limit)
- 6-hour sync interval

### For 10k+ Stores
1. **Implement incremental sync**: Track last_sync_cursor
2. **Use Shopify cursor-based pagination**: Faster for large datasets
3. **Add Redis caching**: Cache dashboard queries
4. **Enable database replication**: For read scaling
5. **Split API/background workers**: Move sync to separate service

### For 100k+ Stores
- Implement multi-region database replication
- Use message queue (Bull/Kafka) for sync jobs
- Implement data warehouse (Snowflake/BigQuery)
- Add CDN for static assets

---

## CI/CD Pipeline

### GitHub Actions Example

```yaml
# .github/workflows/deploy.yml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm install
      - run: npm run build
      - run: npm run lint
      
      - uses: vercel/action@v4
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

---

## Backup & Recovery

### Automated Backups (Supabase)
- Daily backups enabled by default
- 7-day retention on free tier
- Access via Supabase dashboard

### Manual Backup

```bash
# Export database
pg_dump $DATABASE_URL > backup.sql

# Restore
psql $DATABASE_URL < backup.sql
```

---

## Support

For issues:
1. Check logs in Vercel dashboard
2. Query `sync_logs` for error details
3. Verify environment variables are set
4. Check Shopify API status: https://status.shopify.com
