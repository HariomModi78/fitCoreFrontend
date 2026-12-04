import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  UserCheck,
  Clock,
  Calendar,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  MessageSquare,
  Megaphone,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import ConfirmModal from '../components/ui/ConfirmModal';
import apiClient from '../api/apiClient';
import AddMemberModal from '../components/modals/AddMemberModal';
import SendBroadcastModal from '../components/modals/SendBroadcastModal';
import { useAuth } from '../context/AuthContext';
import useDebounce from '../hooks/useDebounce';

export const MembersPage = () => {
  const queryClient = useQueryClient();
  const { isOwner, hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 350);
  const [page, setPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [memberToArchive, setMemberToArchive] = useState(null);

  // Fetch real members from DB with debounced search
  const { data: membersResponse, isLoading } = useQuery({
    queryKey: ['members', { status: activeTab, search: debouncedSearchTerm, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: activeTab,
        search: debouncedSearchTerm,
        page: String(page),
        limit: '10',
      });
      const res = await apiClient.get(`/members?${params.toString()}`);
      return res.data;
    },
    keepPreviousData: true,
    staleTime: 60 * 1000,
  });

  // Fetch plans only when Add Member modal is opened
  const { data: plansData } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await apiClient.get('/membership-plans');
      return res.data;
    },
    enabled: isAddModalOpen,
    staleTime: 5 * 60 * 1000,
  });

  const archiveMutation = useMutation({
    mutationFn: async (memberId) => {
      await apiClient.delete(`/members/${memberId}`);
      return memberId;
    },
    onSuccess: (deletedId) => {
      const fallbackStatus = memberToArchive?.status;
      // Instantly remove member from cache and update all status counts
      queryClient.setQueriesData({ queryKey: ['members'] }, (oldData) => {
        if (!oldData) return oldData;
        if (Array.isArray(oldData)) return oldData.filter((m) => m._id !== deletedId);
        if (oldData.members && Array.isArray(oldData.members)) {
          const removed = oldData.members.find((m) => m._id === deletedId);
          const statusKey = removed?.status || fallbackStatus;
          const nextCounts = oldData.counts ? { ...oldData.counts } : undefined;
          if (nextCounts) {
            nextCounts.total = Math.max(0, (nextCounts.total || 0) - 1);
            if (statusKey && statusKey in nextCounts) {
              nextCounts[statusKey] = Math.max(0, (nextCounts[statusKey] || 0) - 1);
            }
          }
          return {
            ...oldData,
            members: oldData.members.filter((m) => m._id !== deletedId),
            counts: nextCounts,
            pagination:
              oldData.pagination && removed
                ? {
                    ...oldData.pagination,
                    total: Math.max(0, (oldData.pagination.total || 1) - 1),
                  }
                : oldData.pagination,
          };
        }
        return oldData;
      });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
    },
  });

  const handleSendMemberWhatsApp = async (memberId) => {
    try {
      const res = await apiClient.get(`/notifications/member/${memberId}/whatsapp`);
      if (res.data?.whatsappUrl) {
        window.open(res.data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not generate WhatsApp message for member');
    }
  };

  const members = membersResponse?.members || [];
  const counts = membersResponse?.counts || {
    total: 0,
    active: 0,
    expired: 0,
    upcoming: 0,
    suspended: 0,
  };
  const pagination = membersResponse?.pagination || { total: 0, page: 1, pages: 1 };

  const handleExportCSV = () => {
    if (members.length === 0) return;
    const headers = ['Member Code,Name,Phone,Email,Status,Joining Date\n'];
    const rows = members.map(
      (m) =>
        `"${m.memberCode}","${m.name}","${m.phone}","${m.email || ''}","${m.status}","${new Date(
          m.joiningDate
        ).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}"`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FitCore_Members_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const activePercent =
    counts.total > 0 ? Math.round((counts.active / counts.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Members</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage your gym members and their real subscription status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(isOwner || hasPermission('send_notifications')) && (
            <Button
              variant="secondary"
              leftIcon={<Megaphone className="w-4 h-4 text-[#FF7A00]" />}
              onClick={() => setIsBroadcastModalOpen(true)}
            >
              Broadcast Alert
            </Button>
          )}
          {(isOwner || hasPermission('manage_members')) && (
            <Button
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Member
            </Button>
          )}
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Members"
          value={isLoading ? '...' : String(counts.total)}
          change={counts.total > 0 ? `${counts.total} members` : 'None'}
          changePrefix="•"
          isPositive={true}
          icon={<Users className="w-4 h-4" />}
          sparklineData={[counts.total * 0.7, counts.total * 0.85, counts.total]}
          sparklineColor="#FF7A00"
        />

        <StatCard
          title="Active Members"
          value={isLoading ? '...' : String(counts.active)}
          change={`${activePercent}% of total`}
          changePrefix="•"
          isPositive={true}
          icon={<UserCheck className="w-4 h-4" />}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
          sparklineData={[counts.active * 0.7, counts.active * 0.85, counts.active]}
          sparklineColor="#10B981"
        />

        <StatCard
          title="Expiring Soon"
          value={isLoading ? '...' : String(counts.expired)}
          change="Need Renewal"
          changePrefix="•"
          isPositive={false}
          icon={<Clock className="w-4 h-4 text-orange-500" />}
          sparklineData={[counts.expired, counts.expired * 0.9, counts.expired]}
          sparklineColor="#EF4444"
        />

        <StatCard
          title="Upcoming / New"
          value={isLoading ? '...' : String(counts.upcoming)}
          change="Pending start"
          changePrefix="•"
          isPositive={true}
          icon={<Calendar className="w-4 h-4 text-amber-500" />}
          sparklineData={[counts.upcoming, counts.upcoming * 1.2, counts.upcoming]}
          sparklineColor="#FF7A00"
        />
      </div>

      {/* Filter Tabs Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          {[
            { label: 'All', value: 'all', count: counts.total },
            { label: 'Active', value: 'active', count: counts.active },
            { label: 'Expired', value: 'expired', count: counts.expired },
            { label: 'Upcoming', value: 'upcoming', count: counts.upcoming },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setActiveTab(tab.value);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                activeTab === tab.value
                  ? 'bg-[#FF7A00] text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-subtle">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, code..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs text-gray-800 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
          />
        </div>

        <span className="text-xs text-gray-400">
          Showing {members.length} of {pagination.total} records
        </span>
      </div>

      {/* Member Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <div className="w-6 h-6 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading real member records from database...
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-3">
            <Users className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">No members found matching your filter</p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
            >
              Add First Member
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-5">Member</th>
                    <th className="py-3.5 px-4">Member Code</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4">Membership Plan</th>
                    <th className="py-3.5 px-4">Expiry Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {members.map((member) => {
                    const currentSub = member.currentSubscriptionId;
                    const planName = currentSub?.planNameSnapshot || 'No Active Plan';
                    const expiryDate = currentSub?.endDate
                      ? new Date(currentSub.endDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })
                      : 'N/A';

                    return (
                      <tr key={member._id} className="hover:bg-gray-50/80 transition-colors">
                        {/* Member Info */}
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-neutral-200 text-neutral-700 font-bold flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-gray-200">
                              {member.avatar ? (
                                <img
                                  src={member.avatar}
                                  alt={member.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <span>{member.name.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-xs sm:text-sm">
                                {member.name}
                              </p>
                              <p className="text-[11px] text-gray-400">
                                {member.email || 'No email provided'}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Code */}
                        <td className="py-3 px-4 font-mono font-bold text-gray-800">
                          {member.memberCode}
                        </td>

                        {/* Phone */}
                        <td className="py-3 px-4 text-gray-600">
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-gray-400" />
                            {member.phone}
                          </span>
                        </td>

                        {/* Plan */}
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              planName.toLowerCase().includes('quarter')
                                ? 'quarterly'
                                : planName.toLowerCase().includes('half')
                                ? 'halfYearly'
                                : 'monthly'
                            }
                            dot={false}
                          >
                            {planName}
                          </Badge>
                        </td>

                        {/* Expiry */}
                        <td className="py-3 px-4 text-gray-700 font-medium">
                          {expiryDate}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 space-y-1">
                          <div>
                            <Badge
                              variant={
                                member.status === 'active'
                                  ? 'active'
                                  : member.status === 'expired'
                                  ? 'expired'
                                  : 'pending'
                              }
                            >
                              {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                            </Badge>
                          </div>

                          {/* Positive Due */}
                          {Number(member.dueAmount) > 0 && (
                            <div>
                              <span
                                title={
                                  currentSub?.dueReminderDate
                                    ? `Reminder: ${new Date(currentSub.dueReminderDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })} (${currentSub.dueReminderNotes || 'Promised'})`
                                    : 'Pending Balance Due'
                                }
                                className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-extrabold inline-flex items-center gap-1"
                              >
                                <span>₹{Number(member.dueAmount).toLocaleString()} Due</span>
                                {currentSub?.dueReminderDate && <span>⏰</span>}
                              </span>
                            </div>
                          )}

                          {/* Negative Due = Overpaid Advance Balance */}
                          {Number(member.dueAmount) < 0 && (
                            <div>
                              <span
                                title="Member has an advance payment credit balance"
                                className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold inline-flex items-center gap-1"
                              >
                                <span>₹{Math.abs(Number(member.dueAmount)).toLocaleString()} Advance</span>
                                <span>✨</span>
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {member.phone && (isOwner || hasPermission('send_notifications')) && (
                              <button
                                type="button"
                                title="Send WhatsApp Renewal Alert"
                                onClick={() => handleSendMemberWhatsApp(member._id)}
                                className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                              >
                                <MessageSquare className="w-4 h-4" />
                              </button>
                            )}
                            {(isOwner || hasPermission('manage_members')) && (
                              <button
                                title="Archive Member"
                                onClick={() => setMemberToArchive(member)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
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
              {members.map((member) => {
                const currentSub = member.currentSubscriptionId;
                const planName = currentSub?.planNameSnapshot || 'No Active Plan';
                const expiryDate = currentSub?.endDate
                  ? new Date(currentSub.endDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })
                  : 'N/A';

                return (
                  <div key={member._id} className="p-4 space-y-3 bg-white w-full">
                    {/* Top Row: Avatar, Name, Member Code, Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-neutral-200 text-neutral-700 font-bold flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-gray-200">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <span>{member.name.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 text-sm truncate">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-gray-400 font-mono truncate">
                            {member.memberCode}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          member.status === 'active'
                            ? 'active'
                            : member.status === 'expired'
                            ? 'expired'
                            : 'pending'
                        }
                      >
                        {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                      </Badge>
                    </div>

                    {/* Middle Info Grid: Plan, Expiry Date */}
                    <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50/80 rounded-xl text-xs">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-semibold">Plan</span>
                        <span className="font-bold text-gray-800">{planName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block font-semibold">Expires</span>
                        <span className="font-semibold text-gray-700">{expiryDate}</span>
                      </div>
                      <div className="col-span-2 flex items-center justify-between pt-2 border-t border-gray-200/60 mt-1">
                        <span className="flex items-center gap-1.5 text-gray-600 font-mono">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {member.phone}
                        </span>
                        {Number(member.dueAmount) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-extrabold">
                            ₹{Number(member.dueAmount).toLocaleString()} Due
                          </span>
                        )}
                        {Number(member.dueAmount) < 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold">
                            ₹{Math.abs(Number(member.dueAmount)).toLocaleString()} Advance
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-gray-400 truncate max-w-[180px]">
                        {member.email || 'No email provided'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {member.phone && (isOwner || hasPermission('send_notifications')) && (
                          <button
                            type="button"
                            onClick={() => handleSendMemberWhatsApp(member._id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>
                        )}
                        {(isOwner || hasPermission('manage_members')) && (
                          <button
                            title="Archive Member"
                            onClick={() => setMemberToArchive(member)}
                            className="p-1.5 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Real Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 text-xs text-gray-500">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} members)
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <AddMemberModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        plans={plansData?.plans || []}
        onMemberCreated={() => {
          setPage(1);
          if (activeTab === 'expired') {
            setActiveTab('all');
          }
        }}
      />

      <SendBroadcastModal
        isOpen={isBroadcastModalOpen}
        onClose={() => setIsBroadcastModalOpen(false)}
      />

      <ConfirmModal
        isOpen={Boolean(memberToArchive)}
        onClose={() => setMemberToArchive(null)}
        onConfirm={() => {
          if (!memberToArchive) return;
          archiveMutation.mutate(memberToArchive._id, {
            onSuccess: () => setMemberToArchive(null),
          });
        }}
        title="Archive Member"
        message={
          memberToArchive
            ? `Are you sure you want to archive ${memberToArchive.name}? They will be removed from your active members list.`
            : ''
        }
        confirmText="Archive Member"
        cancelText="Cancel"
        variant="danger"
        isLoading={archiveMutation.isPending}
      />
    </div>
  );
};

export default MembersPage;
