#!/bin/bash

# Shopify Insights - Deployment Script

set -e

echo "🚀 Deploying Shopify Insights..."

# Check environment
if [ -z "$DATABASE_URL" ]; then
  echo "❌ DATABASE_URL not set"
  exit 1
fi

if [ -z "$SHOPIFY_API_KEY" ]; then
  echo "❌ SHOPIFY_API_KEY not set"
  exit 1
fi

if [ -z "$JWT_SECRET" ]; then
  echo "❌ JWT_SECRET not set"
  exit 1
fi

echo "✅ Environment variables configured"

# Run migrations
echo "📦 Running database migrations..."
npm run db:migrate

echo "✅ Migrations complete"
echo "🎉 Deployment successful!"
echo ""
echo "Next steps:"
echo "1. Set up webhooks in Shopify admin"
echo "2. Configure callback URL: $NEXT_PUBLIC_APP_URL/api/auth/shopify/callback"
echo "3. Access dashboard: $NEXT_PUBLIC_APP_URL"
