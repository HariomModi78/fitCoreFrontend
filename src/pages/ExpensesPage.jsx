import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Receipt, Plus, Trash2, Calendar, Tag, TrendingDown } from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import apiClient from '../api/apiClient';
import AddExpenseModal from '../components/modals/AddExpenseModal';

export const ExpensesPage = () => {
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Fetch real expenses
  const { data: expensesResponse, isLoading } = useQuery({
    queryKey: ['expenses', { category: selectedCategory }],
    queryFn: async () => {
      const res = await apiClient.get(
        `/expenses${selectedCategory !== 'all' ? `?category=${selectedCategory}` : ''}`
      );
      return res.data;
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/expenses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['expenses']);
      queryClient.invalidateQueries(['financialReport']);
    },
  });

  const expenses = expensesResponse?.expenses || [];
  const summary = expensesResponse?.summary || {
    totalThisMonth: 0,
    totalToday: 0,
    categoryBreakdown: {},
  };

  const rentTotal = summary.categoryBreakdown?.rent || 0;
  const maintenanceTotal =
    (summary.categoryBreakdown?.maintenance || 0) +
    (summary.categoryBreakdown?.equipment || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Expenses & Outflows</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Log and categorize gym operating expenditures.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add Expense
        </Button>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <StatCard
          title="Total Expenses This Month"
          value={isLoading ? '...' : `₹${summary.totalThisMonth.toLocaleString()}`}
          change="Real Logged Costs"
          changePrefix="•"
          isPositive={false}
          icon={<Receipt className="w-4 h-4" />}
          sparklineData={[
            summary.totalThisMonth * 0.5,
            summary.totalThisMonth * 0.8,
            summary.totalThisMonth,
          ]}
          sparklineColor="#EF4444"
        />

        <StatCard
          title="Rent & Utilities"
          value={isLoading ? '...' : `₹${rentTotal.toLocaleString()}`}
          change="Fixed Facility"
          changePrefix="•"
          icon={<TrendingDown className="w-4 h-4" />}
          sparklineData={[rentTotal, rentTotal]}
          sparklineColor="#F59E0B"
        />

        <StatCard
          title="Maintenance & Equipment"
          value={isLoading ? '...' : `₹${maintenanceTotal.toLocaleString()}`}
          change="Asset Upkeep"
          changePrefix="•"
          icon={<Receipt className="w-4 h-4" />}
          sparklineData={[maintenanceTotal, maintenanceTotal]}
          sparklineColor="#171717"
        />
      </div>

      {/* Filter Row */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-gray-100 shadow-subtle">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500">Filter by:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 outline-none"
          >
            <option value="all">All Categories</option>
            <option value="rent">Rent</option>
            <option value="electricity">Electricity / Power</option>
            <option value="equipment">Equipment</option>
            <option value="maintenance">Maintenance</option>
            <option value="staff_salary">Staff Salary</option>
            <option value="cleaning">Cleaning</option>
            <option value="marketing">Marketing</option>
            <option value="other">Other</option>
          </select>
        </div>

        <span className="text-xs text-gray-400">{expenses.length} records</span>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <div className="w-6 h-6 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading real expense records...
          </div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-3">
            <Receipt className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">No expenses logged in this category</p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
            >
              Log First Expense
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-5">Expense Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Recorded By</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {expenses.map((e) => (
                  <tr key={e._id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-gray-900">{e.title}</p>
                      {e.description && (
                        <p className="text-[10px] text-gray-400">{e.description}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase bg-gray-100 text-gray-700 border border-gray-200">
                        {e.category.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-rose-600">
                      ₹{e.amount.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-gray-600">
                      {new Date(e.date).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4 text-gray-500">
                      {e.recordedByName || 'Admin'}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <button
                        title="Delete Expense"
                        onClick={() => {
                          if (window.confirm(`Delete expense "${e.title}"?`)) {
                            deleteExpenseMutation.mutate(e._id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddExpenseModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
};

export default ExpensesPage;
