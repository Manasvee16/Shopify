// components/dashboard/navbar.tsx - Dashboard navbar with tenant selector

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'next-auth/react';

interface Tenant {
  id: string;
  name: string;
}

interface DashboardNavbarProps {
  userEmail: string;
  initialTenantId: string;
}

export default function DashboardNavbar({
  userEmail,
  initialTenantId,
}: DashboardNavbarProps) {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [currentTenantId, setCurrentTenantId] = useState(initialTenantId);
  const [currentTenantName, setCurrentTenantName] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch user's tenants
  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const response = await fetch('/api/tenants/list');
        if (!response.ok) throw new Error('Failed to fetch tenants');

        const data = await response.json();
        setTenants(data.tenants || []);

        // Set current tenant name
        const current = data.tenants?.find((t: Tenant) => t.id === initialTenantId);
        if (current) {
          setCurrentTenantName(current.name);
        }
      } catch (error) {
        console.error('Failed to fetch tenants:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTenants();
  }, [initialTenantId]);

  // Handle tenant change
  const handleTenantChange = (tenantId: string) => {
    setCurrentTenantId(tenantId);
    const tenant = tenants.find((t) => t.id === tenantId);
    if (tenant) {
      setCurrentTenantName(tenant.name);
    }
    // Refresh page with new tenant context
    router.refresh();
  };

  // Handle logout
  const handleLogout = async () => {
    await signOut({ redirect: true, callbackUrl: '/login' });
  };

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo / Brand */}
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="flex items-center gap-2">
              <span className="text-xl font-bold text-gray-900">📊 Shopify Analytics</span>
            </Link>

            {/* Tenant Selector */}
            {tenants.length > 1 && (
              <div className="flex items-center gap-2">
                <label htmlFor="tenant-select" className="text-sm font-medium text-gray-700">
                  Store:
                </label>
                <select
                  id="tenant-select"
                  value={currentTenantId}
                  onChange={(e) => handleTenantChange(e.target.value)}
                  disabled={loading}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-900 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Single tenant display */}
            {tenants.length === 1 && currentTenantName && (
              <div className="text-sm">
                <span className="text-gray-600">Store:</span>
                <span className="ml-2 font-medium text-gray-900">{currentTenantName}</span>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              <span className="text-gray-900 font-medium">{userEmail}</span>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
