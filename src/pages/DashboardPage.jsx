import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Crown,
  IndianRupee,
  Clock,
  UserPlus,
  CreditCard,
  RotateCw,
  Search,
  ChevronDown,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  UserCheck,
  Activity,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import apiClient from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
const AddMemberModal = lazy(() => import('../components/modals/AddMemberModal'));
const RecordPaymentModal = lazy(() => import('../components/modals/RecordPaymentModal'));
const RenewMembershipModal = lazy(() => import('../components/modals/RenewMembershipModal'));
const FindMemberModal = lazy(() => import('../components/modals/FindMemberModal'));

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, gym, isOwner, hasPermission } = useAuth();
  const [timeRange, setTimeRange] = useState('this_month');
  const [isRangeOpen, setIsRangeOpen] = useState(false);
  const rangeDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (rangeDropdownRef.current && !rangeDropdownRef.current.contains(event.target)) {
        setIsRangeOpen(false);
      }
    };
    if (isRangeOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isRangeOpen]);

  // Quick Action Modal states
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isFindMemberOpen, setIsFindMemberOpen] = useState(false);

  // Fetch real database metrics with time range filtering (cached, on-demand sync)
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboardSummary', timeRange],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/summary', {
        params: { range: timeRange },
      });
      return res.data;
    },
    staleTime: 60 * 1000,
  });

  // Fetch plans only when Add Member or Renew modal is opened
  const { data: plansData } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await apiClient.get('/membership-plans');
      return res.data;
    },
    enabled: isAddMemberOpen || isRenewModalOpen,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch members only when Record Payment modal is opened
  const { data: membersData } = useQuery({
    queryKey: ['members', { limit: 50 }],
    queryFn: async () => {
      const res = await apiClient.get('/members?limit=50');
      return res.data;
    },
    enabled: isRecordPaymentOpen,
    staleTime: 60 * 1000,
  });

  // Financial privacy: Only owners or staff with view_reports/view_payments can view revenue
  const canViewFinancials =
    dashboardData?.canViewFinancials ??
    (isOwner || hasPermission('view_reports') || hasPermission('view_payments'));

  const metrics = dashboardData?.metrics || {
    totalMembers: 0,
    activeMembers: 0,
    expiredMembers: 0,
    pendingMembers: 0,
    upcomingRenewals: 0,
    revenueThisPeriod: null,
    revenueGrowthPct: null,
  };

  const revenueChart = dashboardData?.revenueChart || [
    { name: 'Week 1', revenue: 0 },
    { name: 'Week 2', revenue: 0 },
    { name: 'Week 3', revenue: 0 },
    { name: 'Week 4', revenue: 0 },
  ];

  const statusData = dashboardData?.statusBreakdown || [
    { name: 'Active', value: 0, color: '#10B981' },
    { name: 'Expired', value: 0, color: '#FF7A00' },
    { name: 'Pending', value: 0, color: '#D1D5DB' },
  ];

  const popularPlans = dashboardData?.popularPlans || [];
  const recentActivities = dashboardData?.recentActivities || [];

  const activeRatio =
    metrics.totalMembers > 0
      ? Math.round((metrics.activeMembers / metrics.totalMembers) * 100)
      : 0;

  const timeRangeLabels = {
    this_week: 'This Week',
    this_month: 'This Month',
    last_month: 'Last Month',
    this_year: 'This Year',
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Matching Reference Image */}
      <div className="relative z-10 rounded-3xl bg-gradient-to-r from-gray-900 via-gray-800 to-neutral-900 p-6 sm:p-8 text-white shadow-card">
        {/* Glow effect clipped inside dedicated container to allow dropdowns to overflow above */}
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-25 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#FF7A00] via-transparent to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name ? user.name.split(' ')[0] : 'Rahul'}!
            </h1>
            <p className="text-gray-300 text-xs sm:text-sm mt-1">
              Here's what's happening at {gym?.name || 'your gym'} today.
            </p>
          </div>

          {/* Interactive Date Range Filter Dropdown */}
          <div className="relative" ref={rangeDropdownRef}>
            <button
              type="button"
              onClick={() => setIsRangeOpen(!isRangeOpen)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-2 rounded-xl text-xs font-semibold text-white border border-white/20 transition-all shadow-sm active:scale-95"
            >
              <span>{timeRangeLabels[timeRange] || 'This Month'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-80 transition-transform duration-200 ${
                  isRangeOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isRangeOpen && (
              <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-2xl border border-gray-100 py-1.5 z-50 text-xs animate-fade-in">
                {Object.entries(timeRangeLabels).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setTimeRange(key);
                      setIsRangeOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 font-medium transition-colors ${
                      timeRange === key
                        ? 'text-[#C25700] bg-[#FFF5EB] font-bold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Summary Stat Cards with 100% Dynamic Database Values */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Members"
          value={isLoading ? '...' : String(metrics.totalMembers)}
          change={metrics.totalMembers > 0 ? `${metrics.totalMembers} enrolled` : 'No members'}
          changePrefix="•"
          isPositive={true}
          icon={<Users className="w-4 h-4" />}
          sparklineData={[
            metrics.totalMembers * 0.5,
            metrics.totalMembers * 0.8,
            metrics.totalMembers,
          ]}
          sparklineColor="#FF7A00"
        />

        <StatCard
          title="Active Memberships"
          value={isLoading ? '...' : String(metrics.activeMembers)}
          change={`${activeRatio}% active`}
          changePrefix="•"
          isPositive={true}
          icon={<Crown className="w-4 h-4" />}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
          sparklineData={[
            metrics.activeMembers * 0.6,
            metrics.activeMembers * 0.8,
            metrics.activeMembers,
          ]}
          sparklineColor="#10B981"
        />

        {canViewFinancials ? (
          <StatCard
            title={`Revenue (${timeRangeLabels[timeRange] || 'This Month'})`}
            value={isLoading ? '...' : `₹${(metrics.revenueThisPeriod || 0).toLocaleString()}`}
            change={
              metrics.revenueGrowthPct > 0
                ? `+${metrics.revenueGrowthPct}% vs prior`
                : 'Collected'
            }
            changePrefix="•"
            isPositive={true}
            isDark={true}
            icon={<IndianRupee className="w-4 h-4 text-[#FF7A00]" />}
            sparklineData={[
              revenueChart[0]?.revenue || 1,
              revenueChart[1]?.revenue || 1,
              revenueChart[2]?.revenue || 1,
              revenueChart[3]?.revenue || 1,
            ]}
            sparklineColor="#FF7A00"
          />
        ) : (
          <StatCard
            title="Expired Members"
            value={isLoading ? '...' : String(metrics.expiredMembers)}
            change={metrics.expiredMembers > 0 ? `${metrics.expiredMembers} need renewal` : 'All members active'}
            changePrefix="•"
            isPositive={false}
            isDark={true}
            icon={<AlertTriangle className="w-4 h-4 text-amber-400" />}
            sparklineData={[
              metrics.expiredMembers * 0.4,
              metrics.expiredMembers * 0.7,
              metrics.expiredMembers,
            ]}
            sparklineColor="#F59E0B"
          />
        )}

        <StatCard
          title="Upcoming Renewals"
          value={isLoading ? '...' : String(metrics.upcomingRenewals)}
          change="Expiring in 7 days"
          changePrefix="→"
          isPositive={false}
          icon={<Clock className="w-4 h-4" />}
          sparklineData={[1, 2, Math.max(1, metrics.upcomingRenewals)]}
          sparklineColor="#F59E0B"
        />
      </div>

      {/* Middle Grid: Revenue Overview, Quick Actions, Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {!canViewFinancials ? (
          /* Staff View without Financial Permissions: Membership Health & Retention Metrics (6 cols) */
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#171717]">Membership Operations</h2>
                <p className="text-xs text-gray-500">Live overview of gym member registrations and retention</p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
                {activeRatio}% Active Ratio
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 my-auto py-3">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-center">
                <span className="text-[11px] font-semibold text-emerald-800 block">Active Members</span>
                <span className="text-2xl font-black text-emerald-700 mt-1 block">{metrics.activeMembers}</span>
                <span className="text-[10px] text-emerald-600">Currently active</span>
              </div>
              <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-100 text-center">
                <span className="text-[11px] font-semibold text-[#C25700] block">Expired</span>
                <span className="text-2xl font-black text-[#C25700] mt-1 block">{metrics.expiredMembers}</span>
                <span className="text-[10px] text-[#C25700]">Needs renewal</span>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 text-center">
                <span className="text-[11px] font-semibold text-amber-800 block">Expiring (7d)</span>
                <span className="text-2xl font-black text-amber-700 mt-1 block">{metrics.upcomingRenewals}</span>
                <span className="text-[10px] text-amber-600">Expiring soon</span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-400">Total Enrolled: <strong className="text-gray-700">{metrics.totalMembers} members</strong></span>
              <button
                type="button"
                onClick={() => navigate('/members')}
                className="text-xs font-bold text-[#C25700] hover:underline flex items-center gap-1"
              >
                Open Member Directory →
              </button>
            </div>
          </div>
        ) : (
          /* Real Revenue Overview Area Chart: Shown only to Owner or Authorized Financial Staff (6 cols) */
          <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#171717]">Revenue Overview</h2>
                <p className="text-xs text-gray-500">Real-time payment collections from database</p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700">
                {timeRangeLabels[timeRange]}
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChart} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF7A00" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#FF7A00" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#9CA3AF"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip
                    formatter={(value) => [`₹${Number(value).toLocaleString()}`, 'Revenue']}
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderRadius: '12px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#FF7A00"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#revenueGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 100% Functional Quick Actions: Filtered by Granular Staff Permissions (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#171717] mb-1">Quick Actions</h2>
            <p className="text-xs text-gray-500 mb-4">Fast operational shortcuts</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {(isOwner || hasPermission('manage_members')) && (
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(true)}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-gray-50 hover:bg-[#FFF5EB] hover:text-[#FF7A00] transition-all group border border-gray-100 hover:border-[#FF7A00]/30 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs flex items-center justify-center text-gray-700 group-hover:text-[#FF7A00] mb-2 transition-colors">
                  <UserPlus className="w-5 h-5 text-[#FF7A00]" />
                </div>
                <span className="text-xs font-semibold text-gray-800">Add Member</span>
              </button>
            )}

            {(isOwner || hasPermission('record_payments')) && (
              <button
                type="button"
                onClick={() => setIsRecordPaymentOpen(true)}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-gray-50 hover:bg-[#FFF5EB] hover:text-[#FF7A00] transition-all group border border-gray-100 hover:border-[#FF7A00]/30 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs flex items-center justify-center text-gray-700 group-hover:text-[#FF7A00] mb-2 transition-colors">
                  <CreditCard className="w-5 h-5 text-[#FF7A00]" />
                </div>
                <span className="text-xs font-semibold text-gray-800">Record Payment</span>
              </button>
            )}

            {(isOwner || hasPermission('manage_memberships')) && (
              <button
                type="button"
                onClick={() => setIsRenewModalOpen(true)}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-gray-50 hover:bg-[#FFF5EB] hover:text-[#FF7A00] transition-all group border border-gray-100 hover:border-[#FF7A00]/30 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs flex items-center justify-center text-gray-700 group-hover:text-[#FF7A00] mb-2 transition-colors">
                  <RotateCw className="w-5 h-5 text-[#FF7A00]" />
                </div>
                <span className="text-xs font-semibold text-gray-800">Renew Member</span>
              </button>
            )}

            {(isOwner || hasPermission('view_members')) && (
              <button
                type="button"
                onClick={() => setIsFindMemberOpen(true)}
                className="flex flex-col items-center justify-center p-4 rounded-xl bg-gray-50 hover:bg-[#FFF5EB] hover:text-[#FF7A00] transition-all group border border-gray-100 hover:border-[#FF7A00]/30 text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs flex items-center justify-center text-gray-700 group-hover:text-[#FF7A00] mb-2 transition-colors">
                  <Search className="w-5 h-5 text-[#FF7A00]" />
                </div>
                <span className="text-xs font-semibold text-gray-800">Find Member</span>
              </button>
            )}
          </div>
        </div>

        {/* Real Recent Activities (3 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#171717]">Recent Activities</h2>
            <button
              type="button"
              onClick={() => navigate(hasPermission('view_reports') ? '/reports' : '/members')}
              className="text-xs font-semibold text-[#C25700] hover:underline flex items-center gap-1"
            >
              {hasPermission('view_reports') ? 'View All' : 'View Members'} <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-4 my-2 relative before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-0.5 before:bg-gray-100">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No recent activities logged yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act.id} className="flex items-start gap-3 relative">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#FF7A00] ring-4 ring-orange-50 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#171717]">{act.title}</p>
                    <p className="text-gray-500">
                      {act.detail} •{' '}
                      {new Date(act.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Real Membership Status, Real Top Plans, Action Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Real Membership Status Donut (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
          <h2 className="text-base font-bold text-[#171717] mb-2">Membership Status</h2>
          <div className="flex items-center justify-between">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    innerRadius={45}
                    outerRadius={62}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        aria-label={`${entry.name}: ${entry.value}`}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-[#171717]">{metrics.totalMembers}</span>
                <span className="text-[10px] text-gray-500 font-medium">Total</span>
              </div>
            </div>

            <div className="space-y-2 text-xs flex-1 pl-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-gray-600">Active</span>
                </div>
                <span className="font-bold text-[#171717]">{metrics.activeMembers}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A00]" />
                  <span className="text-gray-600">Expired</span>
                </div>
                <span className="font-bold text-[#171717]">{metrics.expiredMembers}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <span className="text-gray-600">Pending</span>
                </div>
                <span className="font-bold text-[#171717]">{metrics.pendingMembers}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Real Top Plans (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-100 p-5 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-bold text-[#171717]">Top Plans</h2>
            {(isOwner || hasPermission('manage_memberships')) && (
              <button
                type="button"
                onClick={() => navigate('/membership-plans')}
                className="text-xs font-semibold text-[#C25700] hover:underline"
              >
                View All →
              </button>
            )}
          </div>

          <div className="space-y-4 my-2">
            {popularPlans.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No plan subscriptions recorded yet.</p>
            ) : (
              popularPlans.map((plan) => (
                <div key={plan.id}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-gray-700">{plan.name}</span>
                    <span className="text-[#C25700]">{plan.percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-[#FF7A00] h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(5, plan.percentage)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Action Promo Banner (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#171717] via-neutral-900 to-black p-5 text-white flex flex-col justify-between shadow-card relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-lg font-extrabold leading-snug">
              Stronger Members.<br />A Healthier Community.
            </h2>
            <p className="text-xs text-gray-400 mt-2">
              Automate renewals, engage members and track cash collections in real time.
            </p>
          </div>
          <div className="mt-5 relative z-10">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddMemberOpen(true)}
              className="text-xs font-bold"
            >
              Grow Your Gym →
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Interactive Dashboard Quick Action Modals (lazy-loaded on open) */}
      <Suspense fallback={null}>
        {isAddMemberOpen && (
          <AddMemberModal
            isOpen={isAddMemberOpen}
            onClose={() => setIsAddMemberOpen(false)}
            plans={plansData?.plans || []}
          />
        )}
        {isRecordPaymentOpen && (
          <RecordPaymentModal
            isOpen={isRecordPaymentOpen}
            onClose={() => setIsRecordPaymentOpen(false)}
            members={membersData?.members || []}
          />
        )}
        {isRenewModalOpen && (
          <RenewMembershipModal
            isOpen={isRenewModalOpen}
            onClose={() => setIsRenewModalOpen(false)}
          />
        )}
        {isFindMemberOpen && (
          <FindMemberModal
            isOpen={isFindMemberOpen}
            onClose={() => setIsFindMemberOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
};

export default DashboardPage;
