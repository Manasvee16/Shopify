# ✅ Getting Started Checklist

## Phase 1: Local Development Setup (15 minutes)

### Prerequisites
- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm 8+ installed (`npm --version`)
- [ ] Docker installed (for PostgreSQL) or PostgreSQL 13+
- [ ] Text editor (VS Code recommended)
- [ ] Git installed

### Step 1: Clone & Install (5 min)
```bash
cd shopify-insights
npm install
```
- [ ] No errors during `npm install`
- [ ] `node_modules/` directory created

### Step 2: Database Setup (5 min)

**Option A: Docker (Easiest)**
```bash
docker run -d --name shopify-db \
  -e POSTGRES_PASSWORD=dev \
  -e POSTGRES_DB=shopify_insights \
  -p 5432:5432 postgres:15
```
- [ ] PostgreSQL container running (`docker ps`)
- [ ] Port 5432 accessible

**Option B: Local PostgreSQL**
```bash
# macOS
brew install postgresql@15
brew services start postgresql@15

# Linux
sudo apt install postgresql-15
sudo service postgresql start

# Windows
# Download from https://www.postgresql.org/download/windows/
```
- [ ] PostgreSQL service running
- [ ] Can connect: `psql postgresql://postgres@localhost`

### Step 3: Environment Variables (2 min)
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
DATABASE_URL=postgresql://postgres:dev@localhost:5432/shopify_insights
SHOPIFY_API_KEY=your_api_key_here
SHOPIFY_API_SECRET=your_api_secret_here
JWT_SECRET=generate_random_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] `.env.local` created
- [ ] `DATABASE_URL` set correctly
- [ ] Placeholder values replaced where noted

### Step 4: Database Migrations (2 min)
```bash
npm run db:migrate
```
- [ ] No errors during migration
- [ ] Tables created in PostgreSQL
- [ ] Can verify: `psql $DATABASE_URL -c "\dt"`

### Step 5: (Optional) Seed Demo Data (1 min)
```bash
npm run db:seed
```
- [ ] Demo tenant created
- [ ] Demo user created (demo@example.com / demo123)
- [ ] Sample customers created

### Step 6: Start Dev Server (1 min)
```bash
npm run dev
```
- [ ] Output shows: "Local: http://localhost:3000"
- [ ] No errors in console

### Step 7: Access Application (1 min)
1. [ ] Open http://localhost:3000 in browser
2. [ ] Landing page loads
3. [ ] Can see "Get Started" button
4. [ ] Navigate to /login and /signup works

---

## Phase 2: Test Core Features (10 minutes)

### Authentication
- [ ] Sign up new account at /signup
  - Email: `test@example.com`
  - Password: Any secure password
  - Submit and verify redirects to dashboard
  
- [ ] Login at /login
  - Use same email/password
  - Verify successful login to dashboard

- [ ] Logout button works
  - Click "Logout"
  - Redirects to /login

### Dashboard
- [ ] Dashboard loads after login
- [ ] Shows 4 metric cards (Customers, Orders, Revenue, Avg Order Value)
- [ ] Shows "Sync Data" button
- [ ] Shows "Logout" button
- [ ] See empty states (0 values) since no Shopify connected

---

## Phase 3: Shopify Setup (10 minutes)

### Create Shopify App

1. [ ] Go to https://shopify.dev/apps/admin/setup
2. [ ] Log in or create account
3. [ ] Create **Custom App**
4. [ ] Set name: "Shopify Insights Dev"
5. [ ] Admin API scopes:
   - [ ] `read_customers`
   - [ ] `read_orders`
   - [ ] `read_products`
   - [ ] `write_webhooks`
   - [ ] `read_webhooks`
6. [ ] Copy **API Key** and **API Secret**
7. [ ] Paste into `.env.local`
8. [ ] Save in Shopify

### Update Redirect URI
1. [ ] In Shopify app settings, add Admin API Credentials
2. [ ] Set Redirect URI: `http://localhost:3000/api/auth/shopify/callback`
3. [ ] Save

### Test OAuth Flow
1. [ ] Restart dev server (`npm run dev`)
2. [ ] Log in to dashboard
3. [ ] Click "Connect Shopify" (when implemented)
4. [ ] Should redirect to Shopify authorization
5. [ ] Authorize the app
6. [ ] Should redirect back with connected store

---

## Phase 4: Test Data Sync (5 minutes)

### Manual Sync
- [ ] In dashboard, click "Sync Data"
- [ ] See "Syncing..." message
- [ ] Check database for synced customers/orders:
  ```bash
  psql $DATABASE_URL -c "SELECT COUNT(*) FROM customers;"
  psql $DATABASE_URL -c "SELECT COUNT(*) FROM orders;"
  ```
- [ ] Verify counts > 0 if store has data

### Monitor Sync Logs
```bash
psql $DATABASE_URL -c "SELECT entity_type, status, records_synced FROM sync_logs ORDER BY created_at DESC LIMIT 5;"
```
- [ ] See sync_customers entries
- [ ] Status should be "completed"
- [ ] records_synced > 0

### Dashboard Updates
- [ ] Metrics update after sync
- [ ] Charts show data
- [ ] Top customers populated

---

## Phase 5: Code Walkthrough (Optional, 15 minutes)

### Understand Structure
1. [ ] Review `lib/db.ts` - Database connection
2. [ ] Review `lib/auth.ts` - JWT & password logic
3. [ ] Review `lib/shopify.ts` - Shopify API client
4. [ ] Review `app/api/auth/login/route.ts` - Login endpoint
5. [ ] Review `app/dashboard/page.tsx` - Dashboard component

### Key Concepts
- [ ] Multi-tenancy: `tenant_id` on all tables
- [ ] Authentication: JWT tokens with 7-day expiry
- [ ] Database: PostgreSQL with proper indexes
- [ ] Shopify: OAuth + REST API integration
- [ ] Sync: Cron jobs + webhooks

---

## Phase 6: Prepare for Production (Optional, 30 minutes)

### Register Shopify Production App
- [ ] Switch Shopify custom app to production
- [ ] Get production API keys
- [ ] Note store URL (mystore.myshopify.com)

### Create Supabase Project
- [ ] Go to https://supabase.com
- [ ] Create new project
- [ ] Choose closest region
- [ ] Copy `DATABASE_URL`

### Prepare Vercel Deployment
- [ ] Push code to GitHub (public or private)
- [ ] Create Vercel account (https://vercel.com)
- [ ] Connect GitHub repository
- [ ] Set up environment variables:
  ```
  DATABASE_URL = <from Supabase>
  SHOPIFY_API_KEY = <production key>
  SHOPIFY_API_SECRET = <production secret>
  JWT_SECRET = <random 32-char string>
  NEXT_PUBLIC_APP_URL = https://your-project.vercel.app
  ```
- [ ] Deploy to Vercel
- [ ] Verify deployment URL works
- [ ] Update Shopify redirect URI to production URL
- [ ] Run migrations on production DB

### Test Production
- [ ] Sign up on production
- [ ] Connect production Shopify store
- [ ] Verify data syncs
- [ ] Check analytics dashboard

---

## Phase 7: Troubleshooting Checklist

### "Cannot find module" errors
- [ ] Run `npm install`
- [ ] Delete `node_modules/` and run `npm install` again
- [ ] Check `.env.local` exists

### Database connection errors
- [ ] Verify PostgreSQL running: `docker ps` or `brew services list`
- [ ] Test connection: `psql $DATABASE_URL`
- [ ] Check `DATABASE_URL` format in `.env.local`
- [ ] Try changing `localhost` to `127.0.0.1`

### Shopify OAuth fails
- [ ] Verify API keys in `.env.local`
- [ ] Check redirect URI matches in Shopify app settings
- [ ] Ensure scopes include `read_customers`, `read_orders`, `read_products`
- [ ] Try generating new app credentials

### Dashboard shows 0 data
- [ ] Verify Shopify store connected (`SELECT * FROM tenants;`)
- [ ] Check sync logs for errors (`SELECT * FROM sync_logs;`)
- [ ] Manually trigger sync again
- [ ] Verify store has actual data in Shopify admin

### Build errors
- [ ] Run `npm run lint` to check for code issues
- [ ] Delete `.next/` folder: `rm -rf .next`
- [ ] Run `npm run build` again
- [ ] Check for TypeScript errors: `npx tsc --noEmit`

---

## Phase 8: Learning & Documentation

### Recommended Reading Order
1. [ ] Read `README.md` - Overview
2. [ ] Read `ARCHITECTURE.md` - Technical deep dive
3. [ ] Read `API.md` - API reference
4. [ ] Read `DEPLOYMENT.md` - Deployment guide
5. [ ] Review code in `app/api/auth/login/route.ts`
6. [ ] Review database schema in `lib/db-schema.ts`

### Key Files to Understand
- [ ] `lib/db.ts` - How queries work
- [ ] `lib/auth.ts` - How JWT tokens created/verified
- [ ] `lib/shopify.ts` - How Shopify API calls made
- [ ] `app/api/analytics/dashboard/route.ts` - How metrics calculated
- [ ] `app/dashboard/page.tsx` - How frontend renders data

### Concepts to Master
- [ ] Multi-tenancy: How data isolated per tenant
- [ ] JWT: How auth tokens work
- [ ] OAuth: How Shopify integration works
- [ ] Cron jobs: How scheduled syncs work
- [ ] Webhooks: How real-time updates work

---

## 🎯 Success Criteria

You've completed setup when:

✅ Local dev server running (`npm run dev`)  
✅ Can sign up and log in  
✅ Dashboard page loads  
✅ PostgreSQL connected with migrations run  
✅ Shopify app created with API keys  
✅ Can manually sync data from Shopify  
✅ Dashboard shows metrics from Shopify store  

---

## ⏭️ Next Steps

1. **Explore Codebase**: Review structure and key files
2. **Implement Features**: Add new features from roadmap
3. **Deploy**: Follow DEPLOYMENT.md for production setup
4. **Customize**: Modify styling, add branding, extend APIs
5. **Integrate**: Connect with external services (Slack, etc.)

---

## 🆘 Need Help?

1. Check **TROUBLESHOOTING** section in `ARCHITECTURE.md`
2. Review error logs in console and database
3. Check `sync_logs` table for sync errors
4. Read API documentation in `API.md`
5. Review code comments in source files

---

**You're ready to go! 🚀**

Start with: `npm run dev`
