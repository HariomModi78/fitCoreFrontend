import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  Crown,
  Calendar,
  Plus,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  Dumbbell,
  Star,
  Gem,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import apiClient from '../api/apiClient';
import CreatePlanModal from '../components/modals/CreatePlanModal';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export const PlansPage = () => {
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Fetch real plans
  const { data: plansResponse, isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await apiClient.get('/membership-plans');
      return res.data;
    },
  });

  // Toggle active/inactive status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ planId, currentStatus }) => {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      await apiClient.patch(`/membership-plans/${planId}`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
    },
  });

  // Delete plan mutation
  const deletePlanMutation = useMutation({
    mutationFn: async (planId) => {
      await apiClient.delete(`/membership-plans/${planId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
    },
  });

  const plans = plansResponse?.plans || [];
  const stats = plansResponse?.stats || {
    totalPlans: 0,
    activePlans: 0,
    totalEnrollments: 0,
  };

  // Generate chart data from real plans
  const chartData = plans.map((p) => ({
    name: p.name.split(' ')[0],
    Enrollments: p.enrollments || 0,
    Revenue: ((p.enrollments || 0) * (p.price || 0)) / 1000,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Membership Plans</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Create, price, and manage membership subscriptions for your gym.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsCreateModalOpen(true)}
        >
          Create Plan
        </Button>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-subtle flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500">Total Plans</span>
            <div className="text-2xl font-bold text-[#171717] mt-0.5">
              {isLoading ? '...' : stats.totalPlans}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-subtle flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500">Active Plans</span>
            <div className="text-2xl font-bold text-[#171717] mt-0.5">
              {isLoading ? '...' : stats.activePlans}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-subtle flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500">Total Enrollments</span>
            <div className="text-2xl font-bold text-[#171717] mt-0.5">
              {isLoading ? '...' : stats.totalEnrollments}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Plans Overview Bar Chart + Features */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Plans Overview Chart (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Plans Overview</h3>
              <p className="text-xs text-gray-500">Enrollments and generated revenue volume (k)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A00]" />
                Enrollments
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#171717]" />
                Revenue (₹k)
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                No plans created yet. Click "+ Create Plan" to add your first.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderRadius: '12px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Enrollments" fill="#FF7A00" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Revenue" fill="#171717" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Plan Features Card (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 p-6 shadow-subtle flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#171717] mb-4">Plan Features</h3>
            <div className="space-y-3.5">
              {[
                'Flexible Custom Durations',
                'Snapshot Price Preservation',
                'Configurable Discount Options',
                'Automated Expiry Alerts',
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50 shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-gray-800">{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>Historical Integrity Protected</span>
            <span className="font-semibold text-[#FF7A00]">Zero Data Drift</span>
          </div>
        </div>
      </div>

      {/* All Plans Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#171717]">All Plans</h3>
          <span className="text-xs text-gray-400">{plans.length} configured plans</span>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-5">Plan Name</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Enrollments</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {plans.map((plan) => (
                <tr key={plan._id} className="hover:bg-gray-50/80 transition-colors">
                  {/* Plan Name */}
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#FFF5EB] flex items-center justify-center shrink-0">
                        <Dumbbell className="w-4 h-4 text-[#FF7A00]" />
                      </div>
                      <span className="font-bold text-gray-900 text-xs sm:text-sm">
                        {plan.name}
                      </span>
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-3.5 px-4 text-gray-600 font-medium">
                    {plan.duration}{' '}
                    {plan.duration === 1
                      ? (plan.durationUnit || 'months').replace(/s$/, '')
                      : plan.durationUnit}
                  </td>

                  {/* Price */}
                  <td className="py-3.5 px-4 font-bold text-gray-900">
                    ₹{plan.price.toLocaleString()}
                  </td>

                  {/* Enrollments */}
                  <td className="py-3.5 px-4 font-semibold text-gray-700">
                    {plan.enrollments || 0}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <Badge variant={plan.status === 'active' ? 'active' : 'inactive'}>
                      {plan.status === 'active' ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Active Toggle Switch */}
                      <div
                        title={`Click to ${plan.status === 'active' ? 'deactivate' : 'activate'}`}
                        onClick={() =>
                          toggleStatusMutation.mutate({
                            planId: plan._id,
                            currentStatus: plan.status,
                          })
                        }
                        className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                          plan.status === 'active' ? 'bg-[#FF7A00]' : 'bg-gray-200'
                        }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                            plan.status === 'active' ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </div>

                      <button
                        title="Archive Plan"
                        onClick={() => {
                          if (window.confirm(`Archive ${plan.name}?`)) {
                            deletePlanMutation.mutate(plan._id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card/Box View (Never overflows X-axis) */}
        <div className="md:hidden divide-y divide-gray-100">
          {plans.map((plan) => (
            <div key={plan._id} className="p-4 space-y-3 bg-white w-full">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF5EB] flex items-center justify-center shrink-0">
                    <Dumbbell className="w-4 h-4 text-[#FF7A00]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">{plan.name}</h4>
                    <span className="text-[11px] text-gray-400 font-medium">
                      {plan.duration}{' '}
                      {plan.duration === 1
                        ? (plan.durationUnit || 'months').replace(/s$/, '')
                        : plan.durationUnit}
                    </span>
                  </div>
                </div>
                <Badge variant={plan.status === 'active' ? 'active' : 'inactive'}>
                  {plan.status === 'active' ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-gray-50/80 rounded-xl text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 block font-semibold">Plan Price</span>
                  <span className="font-extrabold text-gray-900 text-sm">
                    ₹{plan.price.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 block font-semibold">Enrolled Members</span>
                  <span className="font-bold text-gray-700">
                    {plan.enrollments || 0}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-medium">Status Toggle:</span>
                  <div
                    title={`Click to ${plan.status === 'active' ? 'deactivate' : 'activate'}`}
                    onClick={() =>
                      toggleStatusMutation.mutate({
                        planId: plan._id,
                        currentStatus: plan.status,
                      })
                    }
                    className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                      plan.status === 'active' ? 'bg-[#FF7A00]' : 'bg-gray-200'
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        plan.status === 'active' ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </div>

                <button
                  title="Archive Plan"
                  onClick={() => {
                    if (window.confirm(`Archive ${plan.name}?`)) {
                      deletePlanMutation.mutate(plan._id);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 flex items-center gap-1 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Archive</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CreatePlanModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

export default PlansPage;
