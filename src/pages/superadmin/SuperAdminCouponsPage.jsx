import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tag, Plus, Trash2, Check, X, Percent, IndianRupee, Calendar } from 'lucide-react';
import apiClient from '../../api/apiClient';

export const SuperAdminCouponsPage = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form state
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [description, setDescription] = useState('');

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['saasCoupons'],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/coupons');
      return res.data;
    },
  });

  const createCouponMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/superadmin/coupons', payload);
      return res.data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['saasCoupons'] });
      setIsModalOpen(false);
      resetForm();
      setSuccessMessage(`Coupon "${created.code}" created successfully.`);
      setTimeout(() => setSuccessMessage(''), 3500);
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to create coupon');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      await apiClient.patch(`/superadmin/coupons/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saasCoupons'] });
    },
  });

  const deleteCouponMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/superadmin/coupons/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saasCoupons'] });
      setSuccessMessage('Coupon deleted successfully.');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
  });

  const resetForm = () => {
    setCode('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMaxDiscountAmount('');
    setMaxUses('');
    setExpiresAt('');
    setDescription('');
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!code.trim() || !discountValue) {
      setErrorMsg('Coupon code and discount value are required.');
      return;
    }

    createCouponMutation.mutate({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: parseFloat(discountValue),
      maxDiscountAmount: maxDiscountAmount ? parseFloat(maxDiscountAmount) : null,
      maxUses: maxUses ? parseInt(maxUses, 10) : null,
      expiresAt: expiresAt || null,
      description: description.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            SaaS Coupon Codes
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Create promo codes that gym owners can apply when purchasing or renewing FitCore SaaS plans.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon Code</span>
        </button>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Coupons List */}
      <div className="bg-[#111827] border border-gray-800 rounded-3xl overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-gray-500 text-xs">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="p-12 text-center text-gray-400 space-y-3">
            <Tag className="w-10 h-10 text-gray-600 mx-auto" />
            <h3 className="text-base font-bold text-white">No Coupon Codes Yet</h3>
            <p className="text-xs max-w-sm mx-auto text-gray-500">
              Create your first discount coupon (e.g. LAUNCH50 or SAVE500) for gym owners.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead className="bg-gray-900/60 border-b border-gray-800 text-gray-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Discount</th>
                  <th className="px-5 py-3.5">Usage</th>
                  <th className="px-5 py-3.5">Expires</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80">
                {coupons.map((c) => {
                  const isExpired = c.expiresAt && new Date() > new Date(c.expiresAt);
                  return (
                    <tr key={c._id} className="hover:bg-gray-800/30 transition">
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono font-bold tracking-wider">
                          {c.code}
                        </span>
                        {c.description && (
                          <p className="text-[11px] text-gray-400 mt-1">{c.description}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 font-bold text-white">
                        {c.discountType === 'percentage' ? (
                          <span>
                            {c.discountValue}% OFF
                            {c.maxDiscountAmount ? (
                              <span className="text-[10px] text-gray-400 font-normal ml-1">
                                (up to ₹{c.maxDiscountAmount})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span>₹{Number(c.discountValue).toLocaleString('en-IN')} OFF</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-gray-300 font-mono">
                        {c.usedCount || 0} / {c.maxUses ? c.maxUses : '∞'}
                      </td>
                      <td className="px-5 py-4 text-gray-400">
                        {c.expiresAt ? (
                          <span className={isExpired ? 'text-red-400 font-semibold' : ''}>
                            {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                            {isExpired ? ' (Expired)' : ''}
                          </span>
                        ) : (
                          'No expiry'
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.isActive !== false}
                            onChange={(e) =>
                              toggleStatusMutation.mutate({
                                id: c._id,
                                isActive: e.target.checked,
                              })
                            }
                            className="rounded accent-indigo-600"
                          />
                          <span className={c.isActive !== false ? 'text-emerald-400 font-semibold' : 'text-gray-500'}>
                            {c.isActive !== false ? 'Active' : 'Disabled'}
                          </span>
                        </label>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete coupon "${c.code}"?`)) {
                              deleteCouponMutation.mutate(c._id);
                            }
                          }}
                          className="p-1.5 text-gray-500 hover:text-red-400 transition"
                          title="Delete Coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="md:hidden divide-y divide-gray-800/80">
              {coupons.map((c) => {
                const isExpired = c.expiresAt && new Date() > new Date(c.expiresAt);
                return (
                  <div key={c._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono font-bold tracking-wider text-xs">
                          {c.code}
                        </span>
                        {c.description && (
                          <p className="text-[11px] text-gray-400 mt-1 break-words">{c.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete coupon "${c.code}"?`)) {
                            deleteCouponMutation.mutate(c._id);
                          }
                        }}
                        className="p-1.5 text-gray-500 hover:text-red-400 transition shrink-0"
                        title="Delete Coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-3 bg-gray-900/60 rounded-xl text-xs">
                      <div>
                        <span className="text-[10px] text-gray-500 block font-semibold">Discount</span>
                        <span className="font-bold text-white">
                          {c.discountType === 'percentage'
                            ? `${c.discountValue}% OFF`
                            : `₹${Number(c.discountValue).toLocaleString('en-IN')} OFF`}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block font-semibold">Usage</span>
                        <span className="font-mono text-gray-200">
                          {c.usedCount || 0} / {c.maxUses ? c.maxUses : '∞'}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80">
                        <span className={`text-[11px] ${isExpired ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                          {c.expiresAt
                            ? `Exp: ${new Date(c.expiresAt).toLocaleDateString('en-IN')}${isExpired ? ' (Expired)' : ''}`
                            : 'No expiry'}
                        </span>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={c.isActive !== false}
                            onChange={(e) =>
                              toggleStatusMutation.mutate({
                                id: c._id,
                                isActive: e.target.checked,
                              })
                            }
                            className="rounded accent-indigo-600"
                          />
                          <span className={c.isActive !== false ? 'text-emerald-400 font-semibold' : 'text-gray-500'}>
                            {c.isActive !== false ? 'Active' : 'Disabled'}
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Create Coupon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-3xl max-w-md w-full max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-gray-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Create SaaS Coupon</h3>
                  <p className="text-xs text-gray-400">Promo code for gym owners</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto flex-1 min-h-0">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-medium">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Coupon Code *</label>
                <input
                  type="text"
                  placeholder="e.g. WELCOME50"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white font-mono uppercase focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 font-semibold mb-1">
                    {discountType === 'percentage' ? 'Discount (%) *' : 'Discount (₹) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={discountType === 'percentage' ? '100' : undefined}
                    placeholder={discountType === 'percentage' ? 'e.g. 20' : 'e.g. 500'}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {discountType === 'percentage' && (
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1">Max Discount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Optional cap"
                      value={maxDiscountAmount}
                      onChange={(e) => setMaxDiscountAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Max Uses</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 font-semibold mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 font-semibold mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Launch offer 50% off"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-gray-900 border border-gray-700 text-white focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCouponMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold disabled:opacity-50"
                >
                  {createCouponMutation.isPending ? 'Creating...' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminCouponsPage;
