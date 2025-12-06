// components/dashboard/date-filter.tsx - Date range filter

'use client';

import { useState } from 'react';

interface DateFilterProps {
  onApply: (startDate: string, endDate: string) => void;
  loading?: boolean;
}

export default function DateFilter({ onApply, loading }: DateFilterProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Set default date range (last 30 days)
  const setDefault30Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
    onApply(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  // Set last 7 days
  const setLast7Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 7);

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
    onApply(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  // Set last 90 days
  const setLast90Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 90);

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
    onApply(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const handleApply = () => {
    if (startDate && endDate) {
      onApply(startDate, endDate);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200 mb-6">
      <div className="flex flex-col md:flex-row gap-4 items-end">
        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* End Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Apply Button */}
        <button
          onClick={handleApply}
          disabled={!startDate || !endDate || loading}
          className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
        >
          {loading ? 'Applying...' : 'Apply'}
        </button>

        {/* Preset buttons */}
        <div className="flex gap-2">
          <button
            onClick={setLast7Days}
            className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors"
          >
            Last 7 Days
          </button>
          <button
            onClick={setDefault30Days}
            className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors"
          >
            Last 30 Days
          </button>
          <button
            onClick={setLast90Days}
            className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors"
          >
            Last 90 Days
          </button>
        </div>
      </div>
    </div>
  );
}
