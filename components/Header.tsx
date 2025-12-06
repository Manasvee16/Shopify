// Header/Navigation component
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function Header() {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  return (
    <header className="border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold text-indigo-600">📊</span>
          <span className="text-xl font-bold text-gray-900">Shopify Insights</span>
        </Link>
        <nav className="flex items-center gap-4">
          <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">
            Dashboard
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-lg bg-gray-200 px-4 py-2 hover:bg-gray-300"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>
  );
}
