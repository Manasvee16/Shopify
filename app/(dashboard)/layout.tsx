// app/(dashboard)/layout.tsx - Dashboard layout with authentication and navbar

import { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { auth } from '@/auth.config';
import DashboardNavbar from '@/components/dashboard/navbar';

export const metadata = {
  title: 'Dashboard - Shopify Analytics',
  description: 'View your Shopify store metrics and insights',
};

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  // 1. Protect route - only authenticated users
  const session = await getServerSession(auth);

  if (!session?.user) {
    redirect('/login');
  }

  // 2. Verify user has at least one tenant
  if (!session.user.tenantId) {
    redirect('/onboarding');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar with tenant selector */}
      <DashboardNavbar userEmail={session.user.email} initialTenantId={session.user.tenantId} />

      {/* Main content */}
      <div className="container mx-auto px-4 py-8">
        {children}
      </div>
    </div>
  );
}
