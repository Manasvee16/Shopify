// components/dashboard/top-customers-table.tsx - Top customers table

'use client';

interface TopCustomer {
  customerId: string;
  shopifyCustomerId: string;
  name: string;
  email: string;
  totalSpend: string;
  orderCount: number;
}

interface TopCustomersTableProps {
  customers: TopCustomer[];
  loading?: boolean;
}

export default function TopCustomersTable({
  customers,
  loading,
}: TopCustomersTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Customers</h3>
        <div className="text-center py-12">
          <p className="text-gray-500">Loading customers...</p>
        </div>
      </div>
    );
  }

  if (!customers || customers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Customers</h3>
        <div className="text-center py-12">
          <p className="text-gray-500">No customers found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 5 Customers</h3>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Customer
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Email
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Total Spend
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Orders
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Avg Order
              </th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer, index) => {
              const avgOrder = customer.orderCount > 0
                ? (parseFloat(customer.totalSpend) / customer.orderCount).toFixed(2)
                : '0.00';

              return (
                <tr
                  key={customer.customerId}
                  className={`border-b border-gray-100 ${
                    index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                  } hover:bg-gray-100 transition-colors`}
                >
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {customer.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {customer.email}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-green-600">
                    ${customer.totalSpend}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {customer.orderCount}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    ${avgOrder}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        Showing top {customers.length} customers by total spend
      </div>
    </div>
  );
}
