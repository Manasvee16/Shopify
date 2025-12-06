import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Shopify Insights',
  description: 'Multi-tenant Shopify Data Ingestion & Insights Service',
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Shopify Insights</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Intelligent Shopify Analytics
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Connect your Shopify stores, sync customer & order data, and gain actionable insights.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/signup"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-3 rounded-lg font-medium transition"
            >
              Log In
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-lg shadow p-8">
            <div className="text-3xl mb-4">🔗</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Easy Integration</h3>
            <p className="text-gray-600">
              Connect multiple Shopify stores via OAuth with just a few clicks.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-8">
            <div className="text-3xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Real-time Dashboard</h3>
            <p className="text-gray-600">
              View customers, orders, revenue, and trends in a clean, intuitive dashboard.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-8">
            <div className="text-3xl mb-4">🔄</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Auto Sync</h3>
            <p className="text-gray-600">
              Keep data in sync via webhooks or scheduled jobs for always up-to-date insights.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-12">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Key Features</h3>
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Multi-tenant architecture for handling multiple Shopify stores
            </li>
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Secure data isolation using PostgreSQL
            </li>
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Email-based authentication
            </li>
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Comprehensive analytics: customers, orders, products, revenue
            </li>
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Shopify webhook integration for real-time updates
            </li>
            <li className="flex items-center">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-indigo-100 text-indigo-600 mr-3">
                ✓
              </span>
              Built for Vercel deployment
            </li>
          </ul>
        </div>
      </main>

      <footer className="bg-gray-900 text-gray-300 py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>&copy; 2025 Shopify Insights. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
