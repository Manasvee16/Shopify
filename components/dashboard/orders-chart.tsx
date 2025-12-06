// components/dashboard/orders-chart.tsx - Orders timeline chart

'use client';

interface OrdersChartProps {
  data: Array<{
    date: string;
    totalOrders: number;
    totalRevenue: string;
  }>;
  loading?: boolean;
}

export default function OrdersChart({ data, loading }: OrdersChartProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Orders by Date</h3>
        <div className="h-64 flex items-center justify-center">
          <p className="text-gray-500">Loading chart...</p>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Orders by Date</h3>
        <div className="h-64 flex items-center justify-center">
          <p className="text-gray-500">No data available for selected date range</p>
        </div>
      </div>
    );
  }

  // Find max values for scaling
  const maxOrders = Math.max(...data.map((d) => d.totalOrders));
  const maxRevenue = Math.max(...data.map((d) => parseFloat(d.totalRevenue as any)));

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Orders by Date</h3>

      {/* Simple bar chart using CSS */}
      <div className="space-y-4">
        {data.slice(-14).map((item) => {
          const orderHeight = (item.totalOrders / maxOrders) * 100;

          return (
            <div key={item.date}>
              <div className="flex items-end justify-between mb-1">
                <span className="text-xs text-gray-600">{item.date}</span>
                <span className="text-xs font-medium text-gray-900">
                  {item.totalOrders} orders • ${item.totalRevenue}
                </span>
              </div>
              <div className="bg-gray-200 rounded-full h-8 overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all duration-300"
                  style={{ width: `${orderHeight}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 text-xs text-gray-500">
        Showing last 14 days
      </div>
    </div>
  );
}
