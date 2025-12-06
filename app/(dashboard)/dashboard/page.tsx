// app/(dashboard)/dashboard/page.tsx - Main dashboard page

'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import MetricCards from '@/components/dashboard/metric-cards';
import OrdersChart from '@/components/dashboard/orders-chart';
import TopCustomersTable from '@/components/dashboard/top-customers-table';
import DateFilter from '@/components/dashboard/date-filter';

interface SummaryMetrics {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: string;
  averageOrderValue: string;
  repeatCustomersCount: number;
}

interface OrderByDate {
  date: string;
  totalOrders: number;
  totalRevenue: string;
}

interface TopCustomer {
  customerId: string;
  shopifyCustomerId: string;
  name: string;
  email: string;
  totalSpend: string;
  orderCount: number;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // State
  const [summary, setSummary] = useState<SummaryMetrics | null>(null);
  const [orders, setOrders] = useState<OrderByDate[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<{ start: string; end: string } | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  // Set default date range on mount
  useEffect(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);

    setDateRange({
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
    });
  }, []);

  // Fetch metrics
  const fetchMetrics = async (startDate?: string, endDate?: string) => {
    if (!session?.user?.tenantId) {
      return;
    }

    setLoading(true);
    try {
      const tenantId = session.user.tenantId;
      const queryParams = startDate && endDate ? `?startDate=${startDate}&endDate=${endDate}` : '';

      // Fetch summary metrics
      const summaryRes = await fetch(
        `/api/metrics/${tenantId}/summary${queryParams}`
      );
      if (summaryRes.ok) {
        const summaryData = await summaryRes.json();
        setSummary(summaryData.data);
      }

      // Fetch orders by date
      if (startDate && endDate) {
        const ordersRes = await fetch(
          `/api/metrics/${tenantId}/orders-by-date?startDate=${startDate}&endDate=${endDate}`
        );
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.data);
        }
      }

      // Fetch top customers
      const customersRes = await fetch(
        `/api/metrics/${tenantId}/top-customers?limit=5${queryParams}`
      );
      if (customersRes.ok) {
        const customersData = await customersRes.json();
        setTopCustomers(customersData.data);
      }
    } catch (error) {
      console.error('Error fetching metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch with default date range
  useEffect(() => {
    if (dateRange && session?.user?.tenantId) {
      fetchMetrics(dateRange.start, dateRange.end);
    }
  }, [session?.user?.tenantId]);

  // Handle date filter apply
  const handleDateFilterApply = (startDate: string, endDate: string) => {
    setDateRange({ start: startDate, end: endDate });
    fetchMetrics(startDate, endDate);
  };

  if (status === 'loading' || !session?.user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-500">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-600">Welcome back! Here's your store performance.</p>
      </div>

      {/* Date Filter */}
      <DateFilter onApply={handleDateFilterApply} loading={loading} />

      {/* Metric Cards */}
      {summary ? (
        <MetricCards
          totalCustomers={summary.totalCustomers}
          totalOrders={summary.totalOrders}
          totalRevenue={summary.totalRevenue}
          averageOrderValue={summary.averageOrderValue}
        />
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">Loading metrics...</p>
        </div>
      )}

      {/* Charts and Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders Chart */}
        <div className="lg:col-span-2">
          <OrdersChart data={orders} loading={loading} />
        </div>

        {/* Top Customers Table */}
        <div className="lg:col-span-2">
          <TopCustomersTable customers={topCustomers} loading={loading} />
        </div>
      </div>

      {/* Additional Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          💡 <strong>Tip:</strong> Use the date filter above to analyze specific time periods. 
          Metrics automatically update when you change the date range.
        </p>
      </div>
    </div>
  );
}
