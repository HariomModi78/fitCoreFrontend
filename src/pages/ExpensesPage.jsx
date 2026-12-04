import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Receipt, Plus, Trash2, Calendar, Tag, TrendingDown } from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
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
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['financialReport'] });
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
          <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Filter by:</span>
          <div className="w-44 sm:w-52">
            <Select
              size="sm"
              value={selectedCategory}
              options={[
                { value: 'all', label: 'All Categories' },
                { value: 'rent', label: 'Rent' },
                { value: 'electricity', label: 'Electricity / Power' },
                { value: 'equipment', label: 'Equipment' },
                { value: 'maintenance', label: 'Maintenance' },
                { value: 'staff_salary', label: 'Staff Salary' },
                { value: 'cleaning', label: 'Cleaning' },
                { value: 'marketing', label: 'Marketing' },
                { value: 'other', label: 'Other' },
              ]}
              onChange={(e) => setSelectedCategory(e.target.value)}
            />
          </div>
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
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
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
                        {new Date(e.date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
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

            {/* Mobile Card/Box View (Never overflows X-axis) */}
            <div className="md:hidden divide-y divide-gray-100">
              {expenses.map((e) => (
                <div key={e._id} className="p-4 space-y-2.5 bg-white w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{e.title}</p>
                      {e.description && (
                        <p className="text-[11px] text-gray-400 mt-0.5">{e.description}</p>
                      )}
                    </div>
                    <span className="font-extrabold text-rose-600 text-base">
                      ₹{e.amount.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs p-2.5 bg-gray-50/80 rounded-xl">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-white text-gray-700 border border-gray-200">
                      {e.category.replace('_', ' ')}
                    </span>
                    <span className="text-gray-500 text-[11px]">
                      {new Date(e.date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-gray-400">
                      By: {e.recordedByName || 'Admin'}
                    </span>
                    <button
                      title="Delete Expense"
                      onClick={() => {
                        if (window.confirm(`Delete expense "${e.title}"?`)) {
                          deleteExpenseMutation.mutate(e._id);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 flex items-center gap-1 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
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
