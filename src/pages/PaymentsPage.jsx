import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CreditCard,
  IndianRupee,
  Clock,
  AlertCircle,
  Plus,
  Eye,
  Download,
  Calendar,
  MessageSquare,
  CheckCircle2,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  Wallet,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import apiClient from '../api/apiClient';
import RecordPaymentModal from '../components/modals/RecordPaymentModal';
import ReceiptModal from '../components/modals/ReceiptModal';
import useDebounce from '../hooks/useDebounce';

export const PaymentsPage = () => {
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'dues'
  const [dueSubfilter, setDueSubfilter] = useState('all'); // 'all' | 'dues' | 'advances'
  const [collectTarget, setCollectTarget] = useState({ memberId: '', amount: '' });
  const [whatsappLoadingId, setWhatsappLoadingId] = useState(null);
  const [copiedReceipt, setCopiedReceipt] = useState(null);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 350);
  const [selectedMethod, setSelectedMethod] = useState('all');
  const [dueSearchQuery, setDueSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  // Fetch payments with real server-side search, method filter, and pagination
  const {
    data: paymentsResponse,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['payments', { search: debouncedSearchQuery, method: selectedMethod, page: currentPage }],
    queryFn: async () => {
      const res = await apiClient.get('/payments', {
        params: {
          search: debouncedSearchQuery || undefined,
          method: selectedMethod !== 'all' ? selectedMethod : undefined,
          page: currentPage,
          limit: pageSize,
        },
      });
      return res.data;
    },
    keepPreviousData: true,
    staleTime: 60 * 1000,
  });

  // Fetch members only when Record Payment modal is opened
  const { data: membersResponse } = useQuery({
    queryKey: ['members', { limit: 100 }],
    queryFn: async () => {
      const res = await apiClient.get('/members?limit=100');
      return res.data;
    },
    enabled: isRecordModalOpen,
    staleTime: 60 * 1000,
  });

  const payments = paymentsResponse?.payments || [];
  const pendingDues = paymentsResponse?.pendingDues || [];
  const pagination = paymentsResponse?.pagination || {
    total: payments.length,
    page: 1,
    limit: pageSize,
    pages: 1,
  };
  const overview = paymentsResponse?.overview || {
    totalCollectedThisMonth: 0,
    paymentsTodayAmount: 0,
    paymentsTodayCount: 0,
    pendingDuesTotal: 0,
    pendingMembersCount: 0,
    totalAdvanceCredits: 0,
    advanceMembersCount: 0,
  };

  // Filter pending dues client-side by subfilter & search
  const filteredDues = useMemo(() => {
    return pendingDues.filter((d) => {
      const due = Number(d.dueAmount || 0);

      // Subfilter by balance type
      if (dueSubfilter === 'dues' && due <= 0) return false;
      if (dueSubfilter === 'advances' && due >= 0) return false;

      // Filter by member name, phone or code
      if (dueSearchQuery.trim()) {
        const query = dueSearchQuery.toLowerCase();
        const memberName = (d.member?.name || '').toLowerCase();
        const memberPhone = (d.member?.phone || '').toLowerCase();
        const memberCode = (d.member?.memberCode || '').toLowerCase();
        const planName = (d.planName || '').toLowerCase();
        return (
          memberName.includes(query) ||
          memberPhone.includes(query) ||
          memberCode.includes(query) ||
          planName.includes(query)
        );
      }
      return true;
    });
  }, [pendingDues, dueSubfilter, dueSearchQuery]);

  const duesCount = useMemo(
    () => pendingDues.filter((d) => Number(d.dueAmount || 0) > 0).length,
    [pendingDues]
  );
  const advancesCount = useMemo(
    () => pendingDues.filter((d) => Number(d.dueAmount || 0) < 0).length,
    [pendingDues]
  );

  const handleCopyReceipt = (num) => {
    navigator.clipboard?.writeText(num);
    setCopiedReceipt(num);
    setTimeout(() => setCopiedReceipt(null), 2000);
  };

  const handleViewReceipt = async (paymentId) => {
    try {
      const res = await apiClient.get(`/payments/${paymentId}/receipt`);
      setSelectedReceipt(res.data);
    } catch (err) {
      alert('Failed to load receipt details');
    }
  };

  const handleSendDueWhatsApp = async (memberId) => {
    try {
      setWhatsappLoadingId(memberId);
      const res = await apiClient.get(`/notifications/member/${memberId}/whatsapp?type=due`);
      if (res.data?.whatsappUrl) {
        window.open(res.data.whatsappUrl, '_blank');
      } else {
        alert('Could not generate WhatsApp link. Ensure member phone number is present.');
      }
    } catch (err) {
      alert(
        err.response?.data?.message || err.message || 'Failed to generate WhatsApp reminder link'
      );
    } finally {
      setWhatsappLoadingId(null);
    }
  };

  const handleOpenCollectDue = (memberId, dueAmount) => {
    setCollectTarget({ memberId, amount: Math.max(0, dueAmount) });
    setIsRecordModalOpen(true);
  };

  // 1-Click CSV Export
  const handleExportCSV = () => {
    if (activeTab === 'ledger') {
      if (!payments || payments.length === 0) {
        alert('No transactions available to export.');
        return;
      }
      const headers = [
        'Receipt No',
        'Member Name',
        'Member Code',
        'Phone',
        'Plan Snapshot',
        'Amount (INR)',
        'Payment Method',
        'Date',
        'Recorded By',
        'Reference',
      ];
      const rows = payments.map((p) => [
        `"${p.receiptNumber || ''}"`,
        `"${p.memberId?.name || 'Walk-in'}"`,
        `"${p.memberId?.memberCode || ''}"`,
        `"${p.memberId?.phone || ''}"`,
        `"${p.subscriptionId?.planNameSnapshot || 'General'}"`,
        p.amount || 0,
        `"${(p.paymentMethod || '').toUpperCase()}"`,
        `"${p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''}"`,
        `"${p.recordedByName || 'Admin'}"`,
        `"${p.transactionReference || ''}"`,
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `fitcore_transactions_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      if (!filteredDues || filteredDues.length === 0) {
        alert('No balances available to export.');
        return;
      }
      const headers = [
        'Member Name',
        'Member Code',
        'Phone',
        'Plan Name',
        'Payable (INR)',
        'Paid (INR)',
        'Due/Advance (INR)',
        'Status',
        'Reminder Date',
        'Reminder Notes',
      ];
      const rows = filteredDues.map((d) => [
        `"${d.member?.name || 'Member'}"`,
        `"${d.member?.memberCode || ''}"`,
        `"${d.member?.phone || ''}"`,
        `"${d.planName || ''}"`,
        d.payableAmount || 0,
        d.amountPaid || 0,
        d.dueAmount || 0,
        d.dueAmount > 0 ? 'PENDING_DUE' : 'ADVANCE_CREDIT',
        `"${d.dueReminderDate ? new Date(d.dueReminderDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''}"`,
        `"${d.dueReminderNotes || ''}"`,
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute(
        'download',
        `fitcore_dues_and_advances_${new Date().toISOString().split('T')[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getMethodBadge = (method) => {
    const m = (method || '').toLowerCase();
    if (m === 'upi') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          UPI
        </span>
      );
    }
    if (m === 'cash') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Cash
        </span>
      );
    }
    if (m === 'card') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Card
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-200">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        {method ? method.toUpperCase() : 'OTHER'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#171717] tracking-tight">Payments & Billing</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Real cash collections, verifiable member receipts, pending dues, and advance balances.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setCollectTarget({ memberId: '', amount: '' });
              setIsRecordModalOpen(true);
            }}
          >
            Record Payment
          </Button>
        </div>
      </div>

      {/* 4 Interactive Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Collected This Month"
          value={isLoading ? '...' : `₹${overview.totalCollectedThisMonth.toLocaleString()}`}
          change="Realized Cash"
          changePrefix="•"
          isPositive={true}
          icon={<IndianRupee className="w-4 h-4 text-[#FF7A00]" />}
          sparklineData={[
            overview.totalCollectedThisMonth * 0.4,
            overview.totalCollectedThisMonth * 0.7,
            overview.totalCollectedThisMonth,
          ]}
          sparklineColor="#FF7A00"
        />

        <StatCard
          title="Payments Today"
          value={isLoading ? '...' : `₹${overview.paymentsTodayAmount.toLocaleString()}`}
          change={`${overview.paymentsTodayCount} verified txns`}
          changePrefix="•"
          isPositive={true}
          icon={<CreditCard className="w-4 h-4 text-emerald-600" />}
          sparklineData={[100, 200, 300, Math.max(100, overview.paymentsTodayAmount)]}
          sparklineColor="#10B981"
        />

        <div
          onClick={() => {
            setActiveTab('dues');
            setDueSubfilter('dues');
          }}
          className="cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          title="Click to view all pending dues"
        >
          <StatCard
            title="Pending Dues (Click to View)"
            value={isLoading ? '...' : `₹${overview.pendingDuesTotal.toLocaleString()}`}
            change={`${overview.pendingMembersCount} ${overview.pendingMembersCount === 1 ? 'member' : 'members'}`}
            changePrefix="•"
            isPositive={false}
            icon={<AlertCircle className="w-4 h-4 text-rose-500" />}
            sparklineData={[overview.pendingDuesTotal, overview.pendingDuesTotal]}
            sparklineColor="#EF4444"
          />
        </div>

        <div
          onClick={() => {
            setActiveTab('dues');
            setDueSubfilter('advances');
          }}
          className="cursor-pointer transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          title="Click to view all advance credits"
        >
          <StatCard
            title="Advance Credits (Click to View)"
            value={isLoading ? '...' : `₹${(overview.totalAdvanceCredits || 0).toLocaleString()}`}
            change={`${overview.advanceMembersCount || 0} members`}
            changePrefix="•"
            isPositive={true}
            icon={<Wallet className="w-4 h-4 text-cyan-500" />}
            sparklineData={[1, 5, Math.max(1, overview.totalAdvanceCredits || 0)]}
            sparklineColor="#06B6D4"
          />
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center justify-between border-b border-gray-200">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`pb-3 px-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'ledger'
                ? 'border-[#FF7A00] text-[#FF7A00]'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Transaction Ledger</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'ledger'
                  ? 'bg-[#FFF5EB] text-[#FF7A00]'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {pagination.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dues')}
            className={`pb-3 px-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'dues'
                ? 'border-[#FF7A00] text-[#FF7A00]'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <AlertCircle className="w-4 h-4 text-rose-500" />
            <span>Outstanding Dues & Balances</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'dues'
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {pendingDues.length}
            </span>
          </button>
        </div>

        {isFetching && (
          <span className="flex items-center gap-1.5 text-[11px] text-gray-400 pb-2">
            <RefreshCw className="w-3 h-3 animate-spin text-[#FF7A00]" />
            Updating...
          </span>
        )}
      </div>

      {/* TAB 1: Transaction Ledger Table with Search & Method Filter */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-subtle overflow-hidden">
          {/* Filter Toolbar */}
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search receipt, member name, phone, code..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50/80 hover:bg-gray-50 focus:bg-white text-xs text-[#171717] rounded-xl border border-gray-200 focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 outline-none transition-all placeholder:text-gray-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Payment Method Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All Methods' },
                { id: 'upi', label: 'UPI' },
                { id: 'cash', label: 'Cash' },
                { id: 'card', label: 'Card' },
                { id: 'bank_transfer', label: 'Bank Transfer' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setSelectedMethod(btn.id);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedMethod === btn.id
                      ? 'bg-[#171717] text-white shadow-xs'
                      : 'bg-gray-100/80 hover:bg-gray-100 text-gray-600'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="p-16 text-center text-xs text-gray-500">
              <div className="w-7 h-7 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading real transaction records...
            </div>
          ) : payments.length === 0 ? (
            <div className="p-16 text-center text-xs text-gray-500 space-y-3">
              <CreditCard className="w-12 h-12 text-gray-300 mx-auto" />
              <p className="font-bold text-gray-700 text-sm">No payment records found.</p>
              <p className="text-gray-400 max-w-sm mx-auto">
                {searchQuery || selectedMethod !== 'all'
                  ? 'No transactions matched your search or method filter.'
                  : 'No member payments recorded yet. Click below to record the first one.'}
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setCollectTarget({ memberId: '', amount: '' });
                  setIsRecordModalOpen(true);
                }}
              >
                Record Payment
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-5">Receipt No</th>
                      <th className="py-3.5 px-4">Member</th>
                      <th className="py-3.5 px-4">Plan</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4">Method</th>
                      <th className="py-3.5 px-4">Date & Time</th>
                      <th className="py-3.5 px-4">Recorded By</th>
                      <th className="py-3.5 px-5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {payments.map((p) => (
                      <tr key={p._id} className="hover:bg-gray-50/80 transition-colors">
                        {/* Receipt No */}
                        <td className="py-3.5 px-5">
                          <div className="inline-flex items-center gap-1.5 font-mono font-bold text-gray-900 bg-gray-100/90 px-2 py-0.5 rounded-lg border border-gray-200/60">
                            <span>{p.receiptNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyReceipt(p.receiptNumber)}
                              className="text-gray-400 hover:text-gray-600 transition-colors"
                              title="Copy receipt number"
                            >
                              {copiedReceipt === p.receiptNumber ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Member */}
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-gray-900">
                            {p.memberId?.name || 'Walk-in Member'}
                          </p>
                          <p className="text-[10px] text-gray-400 font-mono">
                            {p.memberId?.memberCode ? `${p.memberId.memberCode} • ` : ''}
                            {p.memberId?.phone || ''}
                          </p>
                        </td>

                        {/* Plan */}
                        <td className="py-3.5 px-4 text-gray-700">
                          <span className="font-semibold text-gray-800">
                            {p.subscriptionId?.planNameSnapshot || 'Membership'}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4">
                          <span className="font-extrabold text-emerald-600 text-sm">
                            ₹{(p.amount || 0).toLocaleString()}
                          </span>
                        </td>

                        {/* Method */}
                        <td className="py-3.5 px-4">{getMethodBadge(p.paymentMethod)}</td>

                        {/* Date & Time */}
                        <td className="py-3.5 px-4 text-gray-600">
                          <div className="font-semibold text-gray-900 text-xs">
                            {p.paymentDate
                              ? new Date(p.paymentDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : 'N/A'}
                          </div>
                          <div className="text-[10px] text-gray-400 font-mono">
                            {p.paymentDate
                              ? new Date(p.paymentDate).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true,
                                })
                              : ''}
                          </div>
                        </td>

                        {/* Recorded By */}
                        <td className="py-3.5 px-4 text-gray-500">
                          <span className="text-[11px] font-semibold text-gray-700">
                            {p.recordedByName || 'Admin'}
                          </span>
                        </td>

                        {/* Receipt Action */}
                        <td className="py-3.5 px-5 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="w-3.5 h-3.5 text-[#FF7A00]" />}
                            onClick={() => handleViewReceipt(p._id)}
                          >
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card/Box View (Never overflows X-axis) */}
              <div className="md:hidden divide-y divide-gray-100">
                {payments.map((p) => (
                  <div key={p._id} className="p-4 space-y-3 bg-white w-full">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-gray-900 text-sm">
                          {p.memberId?.name || 'Walk-in Member'}
                        </p>
                        <p className="text-[11px] text-gray-400 font-mono">
                          {p.memberId?.memberCode ? `${p.memberId.memberCode} • ` : ''}
                          {p.memberId?.phone || ''}
                        </p>
                      </div>
                      <span className="font-extrabold text-emerald-600 text-base">
                        ₹{(p.amount || 0).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2.5 bg-gray-50/80 rounded-xl text-xs">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-semibold">Plan</span>
                        <span className="font-semibold text-gray-800 truncate block">
                          {p.subscriptionId?.planNameSnapshot || 'Membership'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block font-semibold">Payment Method</span>
                        <div>{getMethodBadge(p.paymentMethod)}</div>
                      </div>
                      <div className="col-span-2 flex items-center justify-between pt-1 border-t border-gray-200/60 mt-0.5 text-[11px]">
                        <span className="text-gray-500 font-mono">
                          {p.paymentDate
                            ? new Date(p.paymentDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              }) +
                              ' ' +
                              new Date(p.paymentDate).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              })
                            : 'N/A'}
                        </span>
                        <span className="text-gray-400 text-[10px]">
                          By: {p.recordedByName || 'Admin'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center gap-1 font-mono text-xs font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-lg border border-gray-200">
                        <span>{p.receiptNumber}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyReceipt(p.receiptNumber)}
                          className="text-gray-400 hover:text-gray-600 ml-1"
                        >
                          {copiedReceipt === p.receiptNumber ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Eye className="w-3.5 h-3.5 text-[#FF7A00]" />}
                        onClick={() => handleViewReceipt(p._id)}
                      >
                        Receipt
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Pagination Footer */}
          {pagination.pages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>
                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, pagination.total)} of {pagination.total} records
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Previous
                </Button>
                <span className="px-2 font-bold text-gray-700">
                  {currentPage} / {pagination.pages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage >= pagination.pages}
                  onClick={() => setCurrentPage((p) => Math.min(pagination.pages, p + 1))}
                  rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Pending Dues & Advance Credits Table */}
      {activeTab === 'dues' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-subtle overflow-hidden">
          {/* Subfilter & Search Toolbar */}
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Balance Subfilter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDueSubfilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  dueSubfilter === 'all'
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'bg-gray-100/80 hover:bg-gray-100 text-gray-600'
                }`}
              >
                All Balances ({pendingDues.length})
              </button>

              <button
                type="button"
                onClick={() => setDueSubfilter('dues')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  dueSubfilter === 'dues'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/60'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dueSubfilter === 'dues' ? 'bg-white' : 'bg-rose-500'
                  }`}
                />
                Pending Dues ({duesCount})
              </button>

              <button
                type="button"
                onClick={() => setDueSubfilter('advances')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  dueSubfilter === 'advances'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200/60'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dueSubfilter === 'advances' ? 'bg-white' : 'bg-cyan-500'
                  }`}
                />
                Advance Credits ({advancesCount})
              </button>
            </div>

            {/* Search Input for Dues */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={dueSearchQuery}
                onChange={(e) => setDueSearchQuery(e.target.value)}
                placeholder="Search member in balances..."
                className="w-full pl-10 pr-4 py-2 bg-gray-50/80 hover:bg-gray-50 focus:bg-white text-xs text-[#171717] rounded-xl border border-gray-200 focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 outline-none transition-all placeholder:text-gray-400"
              />
              {dueSearchQuery && (
                <button
                  type="button"
                  onClick={() => setDueSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="p-16 text-center text-xs text-gray-500">
              <div className="w-7 h-7 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading member dues and advance credits...
            </div>
          ) : filteredDues.length === 0 ? (
            <div className="p-16 text-center text-xs text-gray-500 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <p className="font-bold text-gray-800 text-sm">
                {dueSubfilter === 'advances'
                  ? 'No members with advance credits currently.'
                  : dueSubfilter === 'dues'
                  ? 'All clear! No members have pending dues.'
                  : 'All member accounts are fully settled.'}
              </p>
              <p className="text-gray-400 max-w-sm mx-auto">
                Members with outstanding dues or excess advance credits will automatically show up
                here in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Dues Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-5">Member</th>
                      <th className="py-3.5 px-4">Plan</th>
                      <th className="py-3.5 px-4">Payable</th>
                      <th className="py-3.5 px-4">Paid</th>
                      <th className="py-3.5 px-4">Balance Status</th>
                      <th className="py-3.5 px-4">Promised / Reminder</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {filteredDues.map((item) => {
                      const dueAmount = Number(item.dueAmount || 0);
                      const isAdvance = dueAmount < 0;
                      const isDue = dueAmount > 0;

                      return (
                        <tr key={item._id} className="hover:bg-gray-50/80 transition-colors">
                          {/* Member Details */}
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-gray-900">{item.member?.name || 'Member'}</p>
                            <p className="text-[10px] text-gray-500 font-mono">
                              {item.member?.memberCode ? `${item.member.memberCode} • ` : ''}
                              {item.member?.phone || 'No phone'}
                            </p>
                          </td>

                          {/* Plan Snapshot */}
                          <td className="py-3.5 px-4 font-semibold text-gray-800">
                            {item.planName || 'Membership'}
                          </td>

                          {/* Payable */}
                          <td className="py-3.5 px-4 text-gray-700">
                            ₹{(item.payableAmount || 0).toLocaleString()}
                          </td>

                          {/* Paid */}
                          <td className="py-3.5 px-4 text-emerald-600 font-semibold">
                            ₹{(item.amountPaid || 0).toLocaleString()}
                          </td>

                          {/* Balance Status */}
                          <td className="py-3.5 px-4">
                            {isDue && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-extrabold text-rose-700 bg-rose-50 border border-rose-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                                ₹{dueAmount.toLocaleString()} Due
                              </span>
                            )}
                            {isAdvance && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-extrabold text-cyan-700 bg-cyan-50 border border-cyan-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                                +₹{Math.abs(dueAmount).toLocaleString()} Advance Credit
                              </span>
                            )}
                            {!isDue && !isAdvance && (
                              <span className="text-emerald-600 font-bold">Settled</span>
                            )}
                          </td>

                          {/* Promised Date / Due Reminder */}
                          <td className="py-3.5 px-4">
                            {isDue && item.dueReminderDate ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                                  <span>⏰</span>
                                  {new Date(item.dueReminderDate).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })}
                                </span>
                                {item.dueReminderNotes && (
                                  <p className="text-[10px] text-gray-500 italic max-w-xs truncate">
                                    "{item.dueReminderNotes}"
                                  </p>
                                )}
                              </div>
                            ) : isAdvance ? (
                              <span className="text-[11px] font-medium text-cyan-600">
                                Auto-adjusts on next renewal
                              </span>
                            ) : (
                              <span className="text-gray-400 text-[11px]">No reminder set</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {isDue && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleSendDueWhatsApp(item.member?._id)}
                                    disabled={whatsappLoadingId === item.member?._id}
                                    title="Send WhatsApp Due Reminder Message"
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs flex items-center gap-1 transition-all"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>WhatsApp</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenCollectDue(item.member?._id, dueAmount)
                                    }
                                    className="px-3 py-1.5 rounded-xl bg-[#171717] hover:bg-[#FF7A00] text-white font-bold text-xs flex items-center gap-1 transition-all shadow-xs"
                                  >
                                    <span>Collect ₹{dueAmount.toLocaleString()}</span>
                                  </button>
                                </>
                              )}

                              {isAdvance && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCollectTarget({
                                      memberId: item.member?._id,
                                      amount: '',
                                    });
                                    setIsRecordModalOpen(true);
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 font-bold text-xs flex items-center gap-1 transition-all"
                                >
                                  <span>+ Add Payment</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card/Box View (Never overflows X-axis) */}
              <div className="md:hidden divide-y divide-gray-100">
                {filteredDues.map((item) => {
                  const dueAmount = Number(item.dueAmount || 0);
                  const isAdvance = dueAmount < 0;
                  const isDue = dueAmount > 0;

                  return (
                    <div key={item._id} className="p-4 space-y-3 bg-white w-full">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-gray-900 text-sm">
                            {item.member?.name || 'Member'}
                          </p>
                          <p className="text-[11px] text-gray-400 font-mono">
                            {item.member?.memberCode ? `${item.member.memberCode} • ` : ''}
                            {item.member?.phone || 'No phone'}
                          </p>
                        </div>
                        <div>
                          {isDue && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-extrabold text-xs text-rose-700 bg-rose-50 border border-rose-200">
                              ₹{dueAmount.toLocaleString()} Due
                            </span>
                          )}
                          {isAdvance && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-extrabold text-xs text-cyan-700 bg-cyan-50 border border-cyan-200">
                              +₹{Math.abs(dueAmount).toLocaleString()} Adv
                            </span>
                          )}
                          {!isDue && !isAdvance && (
                            <span className="text-emerald-600 font-bold text-xs">Settled</span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-2.5 bg-gray-50/80 rounded-xl text-xs text-center">
                        <div>
                          <span className="text-[10px] text-gray-400 block font-semibold">Plan</span>
                          <span className="font-bold text-gray-800 truncate block">
                            {item.planName || 'Plan'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block font-semibold">Payable</span>
                          <span className="font-semibold text-gray-700">
                            ₹{(item.payableAmount || 0).toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block font-semibold">Paid</span>
                          <span className="font-semibold text-emerald-600">
                            ₹{(item.amountPaid || 0).toLocaleString()}
                          </span>
                        </div>

                        {item.dueReminderDate && isDue && (
                          <div className="col-span-3 text-left pt-1.5 border-t border-gray-200/60 mt-0.5 flex items-center justify-between text-[11px]">
                            <span className="text-amber-800 font-semibold flex items-center gap-1">
                              <span>⏰</span> Reminder:{' '}
                              {new Date(item.dueReminderDate).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                              })}
                            </span>
                            {item.dueReminderNotes && (
                              <span className="text-gray-500 italic truncate max-w-[150px]">
                                "{item.dueReminderNotes}"
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        {isDue && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSendDueWhatsApp(item.member?._id)}
                              disabled={whatsappLoadingId === item.member?._id}
                              className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs flex items-center gap-1.5 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleOpenCollectDue(item.member?._id, dueAmount)
                              }
                              className="px-3 py-1.5 rounded-xl bg-[#171717] hover:bg-[#FF7A00] text-white font-bold text-xs flex items-center gap-1 transition shadow-xs"
                            >
                              <span>Collect ₹{dueAmount.toLocaleString()}</span>
                            </button>
                          </>
                        )}

                        {isAdvance && (
                          <button
                            type="button"
                            onClick={() => {
                              setCollectTarget({
                                memberId: item.member?._id,
                                amount: '',
                              });
                              setIsRecordModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 font-bold text-xs flex items-center gap-1 transition"
                          >
                            <span>+ Add Payment</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Modals */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => {
          setIsRecordModalOpen(false);
          setCollectTarget({ memberId: '', amount: '' });
        }}
        members={membersResponse?.members || []}
        initialMemberId={collectTarget.memberId}
        initialAmount={collectTarget.amount}
      />

      <ReceiptModal
        isOpen={!!selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
        receipt={selectedReceipt}
      />
    </div>
  );
};

export default PaymentsPage;
