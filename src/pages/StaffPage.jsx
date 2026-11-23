import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, UserPlus, X, Mail, Phone, User, Check } from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import apiClient from '../api/apiClient';

export const StaffPage = () => {
  const queryClient = useQueryClient();
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'staff',
    permissions: ['view_members', 'record_payments'],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch real staff
  const { data: staffResponse, isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: async () => {
      const res = await apiClient.get('/staff');
      return res.data;
    },
  });

  const staffList = staffResponse || [];

  const handleInvite = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim() || !formData.email.trim()) {
      setError('Staff name and email are required');
      return;
    }

    try {
      setIsSubmitting(true);
      await apiClient.post('/staff', formData);
      queryClient.invalidateQueries(['staff']);
      setIsInviteModalOpen(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        role: 'staff',
        permissions: ['view_members', 'record_payments'],
      });
    } catch (err) {
      setError(err.message || 'Failed to invite staff member');
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePermission = (perm) => {
    if (formData.permissions.includes(perm)) {
      setFormData({
        ...formData,
        permissions: formData.permissions.filter((p) => p !== perm),
      });
    } else {
      setFormData({
        ...formData,
        permissions: [...formData.permissions, perm],
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Staff Management & RBAC</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage staff members and enforce granular permissions across gym operations.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<UserPlus className="w-4 h-4" />}
          onClick={() => setIsInviteModalOpen(true)}
        >
          Invite Staff
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#171717]">Staff Accounts</h3>
          <span className="text-xs text-gray-400">{staffList.length} registered accounts</span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <div className="w-6 h-6 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading staff accounts...
          </div>
        ) : staffList.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-3">
            <ShieldCheck className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">No staff members invited yet.</p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsInviteModalOpen(true)}
            >
              Invite First Staff Member
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-5">Staff Member</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Assigned Permissions</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Joined Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {staffList.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-neutral-800 text-white font-bold flex items-center justify-center shrink-0">
                          {item.userId?.name?.charAt(0).toUpperCase() || 'S'}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{item.userId?.name}</p>
                          <p className="text-[10px] text-gray-400">{item.userId?.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          item.role === 'owner'
                            ? 'bg-[#FFF5EB] text-[#FF7A00] border border-[#FFE0C2]'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.role}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {item.permissions?.map((p) => (
                          <span
                            key={p}
                            className="px-2 py-0.5 rounded bg-gray-50 text-[10px] text-gray-600 border border-gray-200"
                          >
                            {p.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <Badge variant={item.status === 'active' ? 'active' : 'inactive'}>
                        {item.status}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-5 text-right text-gray-500">
                      {new Date(item.joinedDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-[#171717]">Invite Staff Member</h3>
                <p className="text-xs text-gray-400">Assign role and restricted permissions</p>
              </div>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Staff Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vikram Trainer"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@gym.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-2">Permissions</label>
                <div className="space-y-2">
                  {[
                    { id: 'view_members', label: 'View Member Directory' },
                    { id: 'manage_members', label: 'Add & Edit Members' },
                    { id: 'record_payments', label: 'Record Payments & Issue Receipts' },
                    { id: 'manage_memberships', label: 'Renew Subscriptions' },
                    { id: 'view_reports', label: 'View Financial Reports' },
                    { id: 'manage_expenses', label: 'Log Gym Expenses' },
                  ].map((perm) => (
                    <label
                      key={perm.id}
                      className="flex items-center gap-2 cursor-pointer text-gray-700 select-none"
                    >
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(perm.id)}
                        onChange={() => togglePermission(perm.id)}
                        className="rounded text-[#FF7A00] focus:ring-[#FF7A00]"
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setIsInviteModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                >
                  Send Invite
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPage;
