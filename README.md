# Quick Start Guide

## 1. Installation

```bash
# Clone or navigate to project
cd shopify-insights

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local

# Edit .env.local with your values (see ARCHITECTURE.md)
```

## 2. Database Setup

### Option A: Local PostgreSQL (Docker)

```bash
docker run --name shopify-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=shopify_insights \
  -p 5432:5432 \
  -d postgres:15

# Update .env.local
DATABASE_URL=postgresql://postgres:password@localhost:5432/shopify_insights
```

### Option B: Supabase (Cloud)

1. Sign up at https://supabase.com
2. Create project
3. Copy connection string to `.env.local`

### Run Migrations

```bash
npm run db:migrate
npm run db:seed  # Optional: demo data
```

## 3. Shopify Setup

1. Create app at https://shopify.dev/apps
2. Get **API Key** and **API Secret**
3. Set **Redirect URI**: `http://localhost:3000/api/auth/shopify/callback`
4. Add scopes:
   - `read_customers`
   - `read_orders`
   - `read_products`
   - `write_webhooks`
   - `read_webhooks`
5. Copy keys to `.env.local`

## 4. Start Development

```bash
npm run dev
# Open http://localhost:3000
```

## 5. First Steps

1. **Sign Up**: Create account at http://localhost:3000/signup
2. **Connect Store**: 
   - Go to dashboard
   - Click "Connect Shopify"
   - Authorize in Shopify
3. **Sync Data**: Click "Sync Data" to pull customers & orders
4. **View Analytics**: See dashboard metrics

## Common Commands

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run db:migrate   # Create tables
npm run db:seed      # Add demo data
npm run lint         # Check code quality
```

## File Structure

```
shopify-insights/
├── app/
│   ├── api/                    # API endpoints
│   │   ├── auth/              # Login, signup, OAuth
│   │   ├── analytics/         # Dashboard metrics
│   │   ├── sync/              # Manual sync trigger
│   │   ├── tenants/           # Store management
│   │   └── webhooks/          # Shopify webhooks
│   ├── dashboard/             # Dashboard page
│   ├── login/                 # Login page
│   ├── signup/                # Signup page
│   ├── page.tsx               # Home page
│   ├── layout.tsx             # Root layout
│   └── globals.css            # Tailwind styles
├── lib/
│   ├── db.ts                  # Database connection
│   ├── db-schema.ts           # Schema initialization
│   ├── auth.ts                # JWT & password utils
│   ├── shopify.ts             # Shopify API client
│   ├── scheduler.ts           # Cron jobs
│   └── webhooks.ts            # Webhook handlers
├── scripts/
│   ├── migrate.js             # Run migrations
│   └── seed.js                # Seed demo data
├── .env.example               # Environment template
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
├── next.config.js             # Next.js config
├── ARCHITECTURE.md            # Full documentation
└── README.md                  # This file
```

## Troubleshooting

**"Cannot find module 'pg'"**
- Run `npm install`

**"ECONNREFUSED localhost:5432"**
- Postgres not running
- Start Docker: `docker start shopify-db`
- Or use Supabase cloud

**"Shopify API rate limited"**
- Wait a minute, try again
- Shopify allows 2 requests/second

**"Missing token in request"**
- Login first or get token from signup response
- Add to all authenticated requests: `Authorization: Bearer <token>`

## Next: Deployment

See **ARCHITECTURE.md** → "Deployment" section for Vercel + Supabase setup.
