# STEP 1 - Quick Reference Guide

## Project Overview

**Framework**: Next.js 14 (TypeScript, App Router)  
**Database**: PostgreSQL with Prisma ORM  
**Styling**: Tailwind CSS  
**Authentication**: JWT with NextAuth (setup pending)  
**Validation**: Zod schemas  
**Components**: 6 reusable React components  

---

## Quick Start

### 1. Installation
```bash
npm install
```

### 2. Set Environment Variables
Create `.env.local`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/shopify_insights"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"
JWT_SECRET="your-jwt-secret"
```

### 3. Database Setup
```bash
# Generate Prisma client
npm run prisma:generate

# Create database tables
npm run prisma:migrate

# (Optional) Open Prisma Studio
npm run prisma:studio
```

### 4. Start Development
```bash
npm run dev
```

Visit: http://localhost:3000

---

## Key Imports

### Components
```typescript
import { 
  Button, 
  Card, 
  Input, 
  Alert, 
  LoadingSpinner, 
  Header 
} from '@/components';
```

### Auth
```typescript
import { 
  generateToken, 
  verifyToken, 
  hashPassword, 
  comparePassword 
} from '@/lib/auth';
```

### Validation
```typescript
import { 
  SignupSchema, 
  LoginSchema,
  CreateOrderSchema,
  type SignupInput,
  type LoginInput
} from '@/lib/validation';
```

### Database
```typescript
import { prisma } from '@/lib/prisma';
```

### Error Handling
```typescript
import { 
  ValidationError, 
  AuthError, 
  NotFoundError 
} from '@/lib/errors';
```

### Multi-tenant
```typescript
import { 
  getTenantContext, 
  verifyTenantAccess, 
  getTenantId 
} from '@/lib/multi-tenant';
```

---

## Common Patterns

### Form with Validation
```typescript
'use client';

import { useState } from 'react';
import { Input, Button, Alert } from '@/components';
import { SignupSchema, type SignupInput } from '@/lib/validation';

export default function SignupForm() {
  const [data, setData] = useState<SignupInput>({
    email: '',
    password: '',
    tenantName: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate input
    const result = SignupSchema.safeParse(data);
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    // API call
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(result.data),
    });

    if (!response.ok) {
      setError('Signup failed');
      return;
    }

    // Success
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert type="error">{error}</Alert>}
      <Input
        label="Email"
        name="email"
        value={data.email}
        onChange={(e) => setData(prev => ({ ...prev, email: e.target.value }))}
      />
      <Button type="submit">Sign Up</Button>
    </form>
  );
}
```

### API Route with Multi-tenant
```typescript
// app/api/customers/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getTenantId } from '@/lib/multi-tenant';
import { NotFoundError } from '@/lib/errors';

export async function GET(request: NextRequest) {
  const tenantId = getTenantId(request);
  
  const customers = await prisma.customer.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
  });

  if (!customers) {
    throw new NotFoundError('No customers found');
  }

  return NextResponse.json(customers);
}
```

### Prisma Query
```typescript
// Create
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    password: hashedPassword,
    tenantId: 'tenant-123',
    role: 'admin',
  },
});

// Read
const user = await prisma.user.findUnique({
  where: { email: 'user@example.com' },
});

// Update
const user = await prisma.user.update({
  where: { id: 'user-123' },
  data: { lastLogin: new Date() },
});

// Delete (with cascade)
await prisma.tenant.delete({
  where: { id: 'tenant-123' },
});
```

### Error Handling
```typescript
import { ValidationError, AuthError, InternalServerError } from '@/lib/errors';

try {
  // Validation
  if (!email) {
    throw new ValidationError('Email is required');
  }

  // Authentication
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AuthError('User not found');
  }

  // Process...
} catch (error) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }
  
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: 401 }
    );
  }

  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}
```

---

## Project Structure

```
shopify-insights/
├── app/                          # Next.js App Router
│   ├── (auth)/                  # Authentication routes
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/             # Protected dashboard
│   │   └── dashboard/
│   ├── api/                     # API routes
│   ├── layout.tsx               # Root layout
│   └── globals.css              # Tailwind imports
├── components/                   # Reusable components
├── lib/                         # Utilities and helpers
│   ├── auth/                    # JWT & password
│   ├── shopify/                 # Shopify integration
│   ├── validation.ts            # Zod schemas
│   ├── multi-tenant.ts          # Tenant utilities
│   ├── prisma.ts                # DB client
│   ├── errors.ts                # Error classes
│   └── index.ts                 # Barrel export
├── prisma/                      # Database
│   └── schema.prisma            # ORM schema
├── .eslintrc.json               # Linting rules
├── .prettierrc.json             # Format config
└── package.json                 # Dependencies
```

---

## File Naming Conventions

- **Components**: `PascalCase.tsx` (e.g., `Button.tsx`)
- **Pages**: `lowercase.tsx` (e.g., `page.tsx`)
- **Utilities**: `camelCase.ts` (e.g., `multi-tenant.ts`)
- **Types**: Define in `types.ts` or at top of file
- **Constants**: `UPPER_CASE` in `constants.ts`

---

## Development Workflow

### Code Quality
```bash
# Check TypeScript
npm run type-check

# Lint code
npm run lint

# Auto-fix lint issues
npm run lint:fix

# Format code
npm run format
```

### Database
```bash
# Create migration
npm run prisma:migrate

# Reset database
npx prisma migrate reset

# View data in Studio
npm run prisma:studio
```

### Building
```bash
# Production build
npm run build

# Start production server
npm run start
```

---

## Configuration Files

### `.eslintrc.json` - Linting Rules
- Extends: `next/core-web-vitals`
- Includes: TypeScript, React Hooks, Prettier integration
- Disabled: `react/react-in-jsx-scope` (not needed in Next.js 13+)

### `.prettierrc.json` - Formatting
- Width: 100 characters
- Semicolons: Yes
- Quotes: Single
- Trailing commas: ES5
- Plugin: `prettier-plugin-tailwindcss` (sorts Tailwind classes)

### `tsconfig.json` - TypeScript
- Target: ES2020
- Module: ESNext
- Lib: ES2020, DOM
- JSX: React 18
- Strict: true
- moduleResolution: bundler

### `prisma/schema.prisma` - Database
- Provider: postgresql
- URL: `env("DATABASE_URL")`
- Models: 9 (Tenant, User, Customer, Order, OrderItem, Product, SyncLog, Webhook, WebhookEvent)

---

## Deployment Checklist

- [ ] Set all environment variables
- [ ] Run migrations: `npm run prisma:migrate -- --skip-generate`
- [ ] Build project: `npm run build`
- [ ] Run type check: `npm run type-check`
- [ ] Run linter: `npm run lint`
- [ ] Test auth flow locally
- [ ] Configure NextAuth callbacks
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Configure database backups
- [ ] Set up CI/CD pipeline
- [ ] Enable CORS if needed
- [ ] Configure rate limiting
- [ ] Set up logging

---

## Useful Resources

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Zod Docs](https://zod.dev)
- [TypeScript Docs](https://www.typescriptlang.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [ESLint Rules](https://eslint.org/docs/latest/rules)

---

## Troubleshooting

### Prisma Connection Issues
```bash
# Reset the connection
npm run prisma:migrate reset

# Check the DATABASE_URL
echo $DATABASE_URL
```

### TypeScript Errors
```bash
# Regenerate Prisma types
npm run prisma:generate

# Check type compilation
npm run type-check
```

### Linting Issues
```bash
# Auto-fix all issues
npm run lint:fix

# Format code
npm run format
```

### Build Failures
```bash
# Clean build
rm -rf .next

# Rebuild
npm run build
```

---

**Last Updated**: 2024  
**Version**: 1.0
