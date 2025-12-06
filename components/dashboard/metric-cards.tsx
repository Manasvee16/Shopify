// components/dashboard/metric-cards.tsx - Metric cards component

'use client';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: string;
  trend?: { value: number; direction: 'up' | 'down' };
}

function MetricCard({ title, value, unit, icon, trend }: MetricCardProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900">{value}</span>
            {unit && <span className="text-gray-600 text-sm">{unit}</span>}
          </p>
          {trend && (
            <p
              className={`mt-2 text-sm font-medium ${
                trend.direction === 'up' ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {trend.direction === 'up' ? '↑' : '↓'} {Math.abs(trend.value).toFixed(1)}%
            </p>
          )}
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );
}

interface MetricCardsProps {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: string;
  averageOrderValue: string;
}

export default function MetricCards({
  totalCustomers,
  totalOrders,
  totalRevenue,
  averageOrderValue,
}: MetricCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <MetricCard
        title="Total Customers"
        value={totalCustomers}
        icon="👥"
      />
      <MetricCard
        title="Total Orders"
        value={totalOrders}
        icon="📦"
      />
      <MetricCard
        title="Total Revenue"
        value={`$${totalRevenue}`}
        icon="💰"
      />
      <MetricCard
        title="Average Order Value"
        value={`$${averageOrderValue}`}
        icon="📈"
      />
    </div>
  );
}
