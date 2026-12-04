import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck,
  UserPlus,
  X,
  Mail,
  Phone,
  User,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Trash2,
  Edit3,
  AlertTriangle,
  KeyRound,
  Shield,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Select from '../components/ui/Select';
import apiClient from '../api/apiClient';
import { useAuth } from '../context/AuthContext';

const PERMISSION_OPTIONS = [
  { id: 'view_members', label: 'View Member Directory', desc: 'Browse member profiles and active subscriptions' },
  { id: 'manage_members', label: 'Add & Edit Members', desc: 'Create new members, modify details, and archive' },
  { id: 'record_payments', label: 'Record Payments & Issue Receipts', desc: 'Collect cash/UPI payments and download receipts' },
  { id: 'manage_memberships', label: 'Renew Subscriptions', desc: 'Upgrade or extend member subscription plans' },
  { id: 'send_notifications', label: 'Send WhatsApp & Broadcast Alerts', desc: 'Dispatch broadcast notifications and expiry renewal alerts' },
  { id: 'view_reports', label: 'View Financial Reports', desc: 'Access revenue charts and gym performance metrics' },
  { id: 'manage_expenses', label: 'Log Gym Expenses', desc: 'Track gym operational expenses and maintenance bills' },
];

export const StaffPage = () => {
  const queryClient = useQueryClient();
  const { isOwner, user: currentUser } = useAuth();

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [credentialsModalData, setCredentialsModalData] = useState(null);
  const [copied, setCopied] = useState(false);

  // Edit Permissions Modal
  const [editStaff, setEditStaff] = useState(null);
  const [editPermissions, setEditPermissions] = useState([]);
  const [editStatus, setEditStatus] = useState('active');
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete Staff Modal
  const [deleteConfirmStaff, setDeleteConfirmStaff] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    permissions: ['view_members', 'record_payments'],
  });
  const [fieldErrors, setFieldErrors] = useState({});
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

    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Please enter staff name';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Please enter staff email address';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    const cleanPhone = formData.phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone) {
      newErrors.phone = 'Mobile number is required to send WhatsApp credentials';
    } else if (cleanPhone.length !== 10) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

    if (formData.permissions.length === 0) {
      newErrors.permissions = 'Please select at least one permission';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await apiClient.post('/staff', {
        ...formData,
        phone: cleanPhone,
      });

      const newMembership = res.data?.membership;
      if (newMembership) {
        queryClient.setQueriesData({ queryKey: ['staff'] }, (oldData) => {
          if (!oldData) return [newMembership];
          return [...oldData, newMembership];
        });
      }

      setIsInviteModalOpen(false);
      setCredentialsModalData(res.data);
      setFormData({
        name: '',
        email: '',
        phone: '',
        permissions: ['view_members', 'record_payments'],
      });
      setFieldErrors({});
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

  const toggleEditPermission = (perm) => {
    if (editPermissions.includes(perm)) {
      setEditPermissions(editPermissions.filter((p) => p !== perm));
    } else {
      setEditPermissions([...editPermissions, perm]);
    }
  };

  const handleCopyCredentials = () => {
    if (!credentialsModalData?.credentials) return;
    const creds = credentialsModalData.credentials;
    const portalUrl = window.location.origin + '/login';
    const text = `FitCore Staff Login Credentials:
Portal: ${portalUrl}
Name: ${creds.name}
Email: ${creds.email}
Mobile: ${creds.phone}
Password: ${creds.tempPassword || '(Existing account password)'}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleUpdatePermissions = async (e) => {
    e.preventDefault();
    if (!editStaff) return;
    setEditError('');
    try {
      setIsUpdating(true);
      const res = await apiClient.patch(`/staff/${editStaff._id}`, {
        permissions: editPermissions,
        status: editStatus,
      });
      const updatedStaff = res.data;
      if (updatedStaff) {
        queryClient.setQueriesData({ queryKey: ['staff'] }, (oldData) => {
          if (!oldData || !Array.isArray(oldData)) return [];
          return oldData.map((s) => (s._id === updatedStaff._id ? updatedStaff : s));
        });
      }
      setEditStaff(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update staff permissions');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteStaff = async () => {
    if (!deleteConfirmStaff) return;
    setDeleteError('');
    try {
      setIsDeleting(true);
      await apiClient.delete(`/staff/${deleteConfirmStaff._id}`);
      queryClient.setQueriesData({ queryKey: ['staff'] }, (oldData) => {
        if (!oldData || !Array.isArray(oldData)) return [];
        return oldData.filter((s) => s._id !== deleteConfirmStaff._id);
      });
      setDeleteConfirmStaff(null);
    } catch (err) {
      setDeleteError(err.message || 'Failed to remove staff member');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Staff Management & RBAC</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage authorized staff members and enforce granular permissions across gym operations.
          </p>
        </div>
        {isOwner && (
          <Button
            variant="primary"
            leftIcon={<UserPlus className="w-4 h-4" />}
            onClick={() => {
              setError('');
              setFieldErrors({});
              setIsInviteModalOpen(true);
            }}
          >
            Invite Staff
          </Button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#171717]">Staff Accounts</h3>
          <span className="text-xs text-gray-400 font-medium">{staffList.length} registered accounts</span>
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
            {isOwner && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsInviteModalOpen(true)}
              >
                Invite First Staff Member
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/75 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-5">Staff Member</th>
                    <th className="py-3.5 px-4">Contact Phone</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Assigned Permissions</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {staffList.map((item) => {
                    const isPrimaryOwner = item.role === 'owner';
                    const isCurrentLoggedUser = item.userId?._id === currentUser?._id;

                    return (
                      <tr key={item._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-neutral-800 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                              {item.userId?.name?.charAt(0).toUpperCase() || 'S'}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 flex items-center gap-1.5">
                                <span>{item.userId?.name || 'Staff Member'}</span>
                                {isCurrentLoggedUser && (
                                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="text-[10px] text-gray-400">{item.userId?.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-gray-700 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-400" />
                            {item.userId?.phone || '—'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isPrimaryOwner
                                ? 'bg-[#FFF5EB] text-[#FF7A00] border border-[#FFE0C2]'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {item.role}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {isPrimaryOwner ? (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Full Owner Access (All Permissions)
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {item.permissions?.map((p) => (
                                <span
                                  key={p}
                                  className="px-2 py-0.5 rounded bg-gray-50 text-[10px] text-gray-600 border border-gray-200"
                                >
                                  {p.replace(/_/g, ' ')}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <Badge variant={item.status === 'active' ? 'active' : 'inactive'}>
                            {item.status}
                          </Badge>
                        </td>

                        <td className="py-3.5 px-5 text-right">
                          {isOwner && !isPrimaryOwner ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditStaff(item);
                                  setEditPermissions(item.permissions || []);
                                  setEditStatus(item.status || 'active');
                                  setEditError('');
                                }}
                                className="p-1.5 rounded-lg text-gray-500 hover:text-[#FF7A00] hover:bg-orange-50 transition-colors"
                                title="Edit Permissions"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteConfirmStaff(item);
                                  setDeleteError('');
                                }}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Remove Staff"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card/Box View (Never overflows X-axis) */}
            <div className="md:hidden divide-y divide-gray-100">
              {staffList.map((item) => {
                const isPrimaryOwner = item.role === 'owner';
                const isCurrentLoggedUser = item.userId?._id === currentUser?._id;

                return (
                  <div key={item._id} className="p-4 space-y-3 bg-white w-full">
                    {/* Top Row: Avatar, Name, Email, Role */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-neutral-800 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                          {item.userId?.name?.charAt(0).toUpperCase() || 'S'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 text-sm truncate flex items-center gap-1.5">
                            <span className="truncate">{item.userId?.name || 'Staff Member'}</span>
                            {isCurrentLoggedUser && (
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded shrink-0">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-gray-400 truncate">{item.userId?.email}</p>
                        </div>
                      </div>
                      <Badge variant={item.status === 'active' ? 'active' : 'inactive'}>
                        {item.status}
                      </Badge>
                    </div>

                    {/* Middle Details Grid */}
                    <div className="p-2.5 bg-gray-50/80 rounded-xl space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-400 font-semibold uppercase">Role</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isPrimaryOwner
                              ? 'bg-[#FFF5EB] text-[#FF7A00] border border-[#FFE0C2]'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {item.role}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-gray-400 font-semibold uppercase">Phone</span>
                        <span className="font-mono text-gray-700 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {item.userId?.phone || '—'}
                        </span>
                      </div>

                      <div className="pt-1.5 border-t border-gray-200/60">
                        <span className="text-[10px] text-gray-400 font-semibold block mb-1">
                          Permissions
                        </span>
                        {isPrimaryOwner ? (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            Full Owner Access
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {item.permissions?.map((p) => (
                              <span
                                key={p}
                                className="px-2 py-0.5 rounded bg-white text-[10px] text-gray-700 border border-gray-200"
                              >
                                {p.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons on mobile */}
                    {isOwner && !isPrimaryOwner && (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditStaff(item);
                            setEditPermissions(item.permissions || []);
                            setEditStatus(item.status || 'active');
                            setEditError('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-orange-50 text-[#FF7A00] hover:bg-orange-100 text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Roles</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteConfirmStaff(item);
                            setDeleteError('');
                          }}
                          className="p-1.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="Remove Staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 1. Invite Staff Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-[#171717]">Invite Staff Member</h3>
            <p className="text-xs text-gray-400">
              Generates secure credentials and sends WhatsApp notification directly to staff.
            </p>
          </div>
          <button
            onClick={() => setIsInviteModalOpen(false)}
            className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleInvite} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain max-h-[calc(100dvh-130px)] sm:max-h-[calc(88dvh-130px)]">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Staff Member Name *</label>
              <input
                type="text"
                placeholder="e.g. Vikram Trainer"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                className={`w-full px-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.name
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
              {fieldErrors.name && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1">
                  <span>⚠️</span> {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Email Address *</label>
              <input
                type="email"
                placeholder="e.g. trainer@gym.com"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                className={`w-full px-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.email
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
              {fieldErrors.email && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1">
                  <span>⚠️</span> {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Mobile Number (Required for WhatsApp) *
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number (e.g. 9876543210)"
                  value={formData.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setFormData({ ...formData, phone: val });
                    if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  className={`w-full px-3 py-2 rounded-xl border outline-none font-mono transition-colors ${
                    fieldErrors.phone
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
                <span className="absolute right-3 top-2.5 text-[10px] text-gray-400 font-bold">
                  {formData.phone.length}/10
                </span>
              </div>
              {fieldErrors.phone && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1">
                  <span>⚠️</span> {fieldErrors.phone}
                </p>
              )}
              <p className="text-[11px] text-gray-400 mt-1">
                Login credentials and temporary password will be sent to this WhatsApp number automatically.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-semibold text-gray-700">Assign Permissions *</label>
                <span className="text-[10px] text-gray-400 font-bold">
                  {formData.permissions.length} selected
                </span>
              </div>
              {fieldErrors.permissions && (
                <p className="text-red-500 text-[11px] font-medium mb-1.5">
                  <span>⚠️</span> {fieldErrors.permissions}
                </p>
              )}
              <div className="space-y-1.5 bg-gray-50 p-2.5 rounded-xl border border-gray-200 max-h-48 sm:max-h-56 overflow-y-auto pr-1">
                {PERMISSION_OPTIONS.map((perm) => (
                  <label
                    key={perm.id}
                    className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-white cursor-pointer text-gray-700 select-none transition-colors border border-transparent hover:border-gray-200"
                  >
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(perm.id)}
                      onChange={() => togglePermission(perm.id)}
                      className="mt-0.5 rounded text-[#FF7A00] focus:ring-[#FF7A00]"
                    />
                    <div>
                      <span className="font-semibold text-gray-800 block">{perm.label}</span>
                      <span className="text-[10px] text-gray-400 block leading-tight">{perm.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2.5 shrink-0 mt-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsInviteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
            >
              Invite & Send Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* 2. Success Credentials Modal (Shows password & WhatsApp direct action) */}
      <Modal
        isOpen={!!credentialsModalData}
        onClose={() => setCredentialsModalData(null)}
        maxWidth="max-w-md"
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold text-xl shadow-sm">
                🎉
              </div>
              <div>
                <h3 className="text-base font-extrabold text-gray-900">
                  Staff Member Invited Successfully!
                </h3>
                <p className="text-xs text-gray-500">
                  Account is ready. Temporary login credentials generated.
                </p>
              </div>
            </div>
            <button
              onClick={() => setCredentialsModalData(null)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0 max-h-[calc(100dvh-130px)] sm:max-h-[calc(88dvh-130px)]">
            {/* Credentials Card */}
            <div className="p-4 bg-neutral-900 text-white rounded-2xl space-y-2.5 font-mono text-xs border border-neutral-800">
              <div className="flex items-center justify-between text-[11px] text-gray-400 border-b border-neutral-800 pb-2">
                <span className="uppercase tracking-wider font-sans font-bold text-[#FF7A00]">
                  Login Credentials
                </span>
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="flex items-center gap-1 text-white hover:text-[#FF7A00] transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="font-sans font-semibold text-[11px]">
                    {copied ? 'Copied!' : 'Copy'}
                  </span>
                </button>
              </div>

              <div className="space-y-1.5">
                <div>
                  <span className="text-gray-400 text-[10px] block font-sans">Staff Name:</span>
                  <span className="font-bold text-white">{credentialsModalData?.credentials?.name}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block font-sans">Login Email:</span>
                  <span className="font-bold text-white">{credentialsModalData?.credentials?.email}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block font-sans">Mobile:</span>
                  <span className="font-bold text-white">{credentialsModalData?.credentials?.phone}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block font-sans">Temporary Password:</span>
                  {credentialsModalData?.credentials?.tempPassword ? (
                    <span className="inline-block break-all font-extrabold text-[#FF7A00] text-sm tracking-wider bg-neutral-800 px-2 py-0.5 rounded">
                      {credentialsModalData?.credentials?.tempPassword}
                    </span>
                  ) : (
                    <span className="text-emerald-400 text-[11px] font-sans">
                      User has existing FitCore account (can login with existing password)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* WhatsApp Notification Banner */}
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 space-y-2">
              <p className="font-semibold flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#25D366] shrink-0" />
                <span>
                  WhatsApp notification dispatched to{' '}
                  <strong className="font-mono">({credentialsModalData?.credentials?.phone})</strong>.
                </span>
              </p>
              {credentialsModalData?.whatsappUrl && (
                <a
                  href={credentialsModalData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Open / Resend on WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              )}
            </div>
          </div>

          <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex justify-end shrink-0 mt-auto">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCredentialsModalData(null)}
            >
              Done
            </Button>
          </div>
        </div>
      </Modal>

      {/* 3. Edit Staff Permissions Modal */}
      <Modal
        isOpen={!!editStaff}
        onClose={() => setEditStaff(null)}
        maxWidth="max-w-md"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-[#171717]">Edit Staff Permissions</h3>
            <p className="text-xs text-gray-400">
              Update access roles for {editStaff?.userId?.name || 'Staff Member'}
            </p>
          </div>
          <button
            onClick={() => setEditStaff(null)}
            className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleUpdatePermissions} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain max-h-[calc(100dvh-130px)] sm:max-h-[calc(88dvh-130px)]">
            {editError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
                {editError}
              </div>
            )}

            <div>
              <Select
                label="Account Status"
                value={editStatus}
                options={[
                  { value: 'active', label: 'Active (Full Staff Access)', badge: 'Active' },
                  { value: 'suspended', label: 'Suspended (Access Temporarily Blocked)', badge: 'Suspended' },
                ]}
                onChange={(e) => setEditStatus(e.target.value)}
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-2">Granular Permissions</label>
              <div className="space-y-1.5 bg-gray-50 p-2.5 rounded-xl border border-gray-200 max-h-48 sm:max-h-56 overflow-y-auto pr-1">
                {PERMISSION_OPTIONS.map((perm) => (
                  <label
                    key={perm.id}
                    className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-white cursor-pointer text-gray-700 select-none transition-colors border border-transparent hover:border-gray-200"
                  >
                    <input
                      type="checkbox"
                      checked={editPermissions.includes(perm.id)}
                      onChange={() => toggleEditPermission(perm.id)}
                      className="mt-0.5 rounded text-[#FF7A00] focus:ring-[#FF7A00]"
                    />
                    <div>
                      <span className="font-semibold text-gray-800 block">{perm.label}</span>
                      <span className="text-[10px] text-gray-400 block leading-tight">{perm.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2.5 shrink-0 mt-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setEditStaff(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isUpdating}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* 4. Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirmStaff}
        onClose={() => setDeleteConfirmStaff(null)}
        maxWidth="max-w-sm"
      >
        <div className="p-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Remove Staff Member?</h3>
            <p className="text-xs text-gray-500 mt-1">
              Are you sure you want to remove{' '}
              <strong className="text-gray-800">{deleteConfirmStaff?.userId?.name}</strong> from your gym?
              They will immediately lose all access to gym members, payments, and operational records.
            </p>
          </div>

          {deleteError && (
            <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-xl font-semibold">
              {deleteError}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDeleteConfirmStaff(null)}
            >
              Cancel
            </Button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDeleteStaff}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition shadow-sm disabled:opacity-50"
            >
              {isDeleting ? 'Removing...' : 'Yes, Remove Staff'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default StaffPage;
