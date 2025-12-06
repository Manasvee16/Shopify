# 🚀 START HERE

## Welcome to Shopify Insights

You now have a **complete, production-ready multi-tenant SaaS application** for Shopify analytics.

---

## ⚡ Quick Start (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Database (Choose One)

**Option A: Docker (Easiest)**
```bash
docker run -d --name shopify-db \
  -e POSTGRES_PASSWORD=dev \
  -e POSTGRES_DB=shopify_insights \
  -p 5432:5432 postgres:15
```

**Option B: Supabase (Cloud)**
- Sign up at https://supabase.com
- Create project, copy connection string

### 3. Configure Environment
```bash
cp .env.example .env.local
# Edit .env.local with your values:
# - DATABASE_URL
# - SHOPIFY_API_KEY
# - SHOPIFY_API_SECRET
# - JWT_SECRET
```

### 4. Run Migrations
```bash
npm run db:migrate
npm run db:seed  # Optional: add demo data
```

### 5. Start Development
```bash
npm run dev
# Open http://localhost:3000
```

### 6. Sign Up & Test
- Go to http://localhost:3000/signup
- Create account
- Explore dashboard
- (Later) Connect your Shopify store

---

## 📚 Documentation

| Document | Purpose | Read Time |
|----------|---------|-----------|
| **[README.md](README.md)** | Overview & quick start | 5 min |
| **[GETTING_STARTED.md](GETTING_STARTED.md)** | Step-by-step setup guide | 15 min |
| **[ARCHITECTURE.md](ARCHITECTURE.md)** | Technical deep dive | 30 min |
| **[API.md](API.md)** | API reference & testing | 20 min |
| **[DEPLOYMENT.md](DEPLOYMENT.md)** | Production deployment | 20 min |
| **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** | Features & highlights | 10 min |
| **[FILE_MANIFEST.md](FILE_MANIFEST.md)** | File structure & contents | 10 min |

**Recommended reading order:**
1. This file (you are here)
2. [GETTING_STARTED.md](GETTING_STARTED.md) - Follow the checklist
3. [ARCHITECTURE.md](ARCHITECTURE.md) - Understand the design
4. Browse the code in `app/` and `lib/`

---

## 🎯 What You Have

### ✅ Backend
- Complete REST API with 8 endpoints
- JWT authentication
- Shopify OAuth integration
- PostgreSQL database with 8 tables
- Data sync via cron jobs + webhooks
- Webhook receiver for real-time updates

### ✅ Frontend
- Landing page
- Email/password login & signup
- Analytics dashboard with charts
- Top customers leaderboard
- Manual sync button
- Responsive design (mobile-friendly)

### ✅ Documentation
- Complete architecture guide
- API reference with examples
- Deployment guide
- Troubleshooting guide
- Setup checklist

### ✅ Production Ready
- TypeScript throughout
- Error handling & validation
- Security best practices
- Database indexes for performance
- Environment variable configuration
- Deployment scripts

---

## 🔧 Common Tasks

### Add a New Page
1. Create `app/new-page/page.tsx`
2. Use `'use client'` for interactive components
3. Import components, add content
4. Access via `http://localhost:3000/new-page`

### Add an API Endpoint
1. Create `app/api/feature/route.ts`
2. Export `GET`, `POST`, etc. functions
3. Use `verifyToken()` for auth
4. Call `query()` for database
5. Return `NextResponse.json(data)`

### Query Database
```typescript
import { query } from '@/lib/db';

const result = await query('SELECT * FROM customers WHERE tenant_id = $1', [tenantId]);
const rows = result.rows;
```

### Call Shopify API
```typescript
import { ShopifyClient } from '@/lib/shopify';

const client = new ShopifyClient(storeUrl, accessToken);
const customers = await client.getCustomers();
```

### Deploy to Production
1. Push to GitHub
2. Connect to Vercel
3. Set environment variables
4. Vercel deploys automatically
5. See [DEPLOYMENT.md](DEPLOYMENT.md) for details

---

## 📋 File Structure

```
shopify-insights/
├── app/                      # Next.js app & pages
│   ├── api/                 # REST API endpoints
│   ├── dashboard/           # Dashboard page
│   ├── login/               # Login page
│   ├── signup/              # Signup page
│   └── page.tsx             # Home page
├── lib/                      # Core utilities
│   ├── db.ts                # Database connection
│   ├── auth.ts              # JWT & password
│   ├── shopify.ts           # Shopify API client
│   ├── scheduler.ts         # Cron jobs
│   └── webhooks.ts          # Webhook handlers
├── scripts/                  # Build & seed scripts
├── .env.example             # Environment template
├── package.json             # Dependencies
├── tsconfig.json            # TypeScript config
├── README.md                # Quick start
└── ARCHITECTURE.md          # Full documentation
```

---

## 🏃 Next Steps

### Immediate (Today)
- [ ] Run `npm install`
- [ ] Set up database
- [ ] Run `npm run dev`
- [ ] Test signup/login at http://localhost:3000

### This Week
- [ ] Create Shopify app at https://shopify.dev/apps
- [ ] Get API keys
- [ ] Set up webhook receiver
- [ ] Connect your Shopify store
- [ ] Verify data syncs

### This Month
- [ ] Deploy to production (Vercel + Supabase)
- [ ] Invite team members
- [ ] Customize dashboard
- [ ] Set up monitoring
- [ ] Review [next steps roadmap](ARCHITECTURE.md#next-steps)

---

## 🆘 Troubleshooting

### "Cannot find module"
```bash
npm install
npm run dev
```

### "Database connection failed"
```bash
# Check Docker
docker ps

# Or check Supabase credentials
echo $DATABASE_URL
```

### "Shopify API error"
- Verify API keys in `.env.local`
- Check store URL format: `mystore.myshopify.com`
- Ensure app has proper scopes

### More Help
See **Troubleshooting** in [ARCHITECTURE.md](ARCHITECTURE.md#troubleshooting)

---

## 🎓 Key Technologies

- **Frontend**: Next.js 14 + React 18 + TypeScript
- **Backend**: Next.js API Routes (serverless)
- **Database**: PostgreSQL
- **Auth**: JWT + bcryptjs
- **Shopify**: REST API + OAuth 2.0
- **Styling**: Tailwind CSS + Recharts
- **Deployment**: Vercel + Supabase

---

## 📞 Support

For questions or issues:
1. Check the **Troubleshooting** section in [ARCHITECTURE.md](ARCHITECTURE.md)
2. Review [API.md](API.md) for endpoint details
3. Check database logs: `SELECT * FROM sync_logs;`
4. Review code comments in source files
5. Search stack overflow with error message

---

## ✨ Features at a Glance

- ✅ Multi-tenant support (unlimited stores per Shopify account)
- ✅ Email/password authentication
- ✅ Shopify OAuth integration
- ✅ Real-time data sync (webhooks + cron jobs)
- ✅ Analytics dashboard (metrics, charts, top customers)
- ✅ Secure (JWT, bcryptjs, webhook verification)
- ✅ Production-ready (TypeScript, error handling, logging)
- ✅ Fully documented (6 comprehensive guides)
- ✅ Ready to deploy (Vercel + Supabase)

---

## 🚀 Ready?

1. **Start development**: `npm run dev`
2. **Follow the setup**: [GETTING_STARTED.md](GETTING_STARTED.md)
3. **Understand architecture**: [ARCHITECTURE.md](ARCHITECTURE.md)
4. **Deploy to production**: [DEPLOYMENT.md](DEPLOYMENT.md)

---

## 📈 Roadmap

See [ARCHITECTURE.md → Next Steps](ARCHITECTURE.md#next-steps) for:
- Multi-store support
- Advanced analytics
- Custom events
- Team collaboration
- Role-based access control
- Data warehouse integration

---

**You're all set! 🎉**

**Next action:** Run `npm run dev` and visit http://localhost:3000

---

Built with ❤️ for Shopify merchants
