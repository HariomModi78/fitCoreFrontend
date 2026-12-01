import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Megaphone,
  Users,
  Send,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  ExternalLink,
  Tag,
  Calendar,
  Check,
  ChevronRight,
} from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';

export const SendBroadcastModal = ({ isOpen, onClose, existingBroadcast = null }) => {
  const { gym } = useAuth();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    targetAudience: 'all',
    category: 'general',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  // If opening an existing broadcast from Notifications page
  useEffect(() => {
    if (existingBroadcast && isOpen) {
      setBroadcastResult({
        broadcast: existingBroadcast,
        totalRecipients: existingBroadcast.recipientCount || existingBroadcast.broadcastRecipients?.length || 0,
        membersWithPhone: existingBroadcast.broadcastRecipients?.filter((r) => !!r.phone).length || 0,
        sentDirectCount: existingBroadcast.broadcastRecipients?.filter((r) => r.dispatched).length || 0,
        recipientQueue: existingBroadcast.broadcastRecipients || [],
      });
      setFormData({
        title: existingBroadcast.title?.replace('📢 ', '') || '',
        message: existingBroadcast.message || '',
        targetAudience: existingBroadcast.targetAudience || 'all',
        category: existingBroadcast.category || 'general',
      });
    } else if (!existingBroadcast && isOpen) {
      // New composition
      setBroadcastResult(null);
    }
  }, [existingBroadcast, isOpen]);

  // Fetch real-time count of members in this gym matching target audience
  const { data: audienceData, isLoading: isLoadingCount } = useQuery({
    queryKey: ['broadcast-preview', formData.targetAudience],
    queryFn: async () => {
      const res = await apiClient.get(
        `/notifications/broadcast/preview?targetAudience=${formData.targetAudience}`
      );
      return res.data;
    },
    enabled: isOpen && !broadcastResult,
  });

  const categories = [
    { id: 'general', label: 'Announcement', icon: '📢', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { id: 'holiday', label: 'Holiday / Closed', icon: '🏖️', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    { id: 'offer', label: 'Festival Offer', icon: '🎁', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { id: 'maintenance', label: 'Maintenance', icon: '🔧', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    { id: 'emergency', label: 'Urgent Alert', icon: '🚨', color: 'bg-red-50 text-red-700 border-red-200' },
  ];

  const quickTemplates = [
    {
      label: 'Holiday Closure',
      category: 'holiday',
      title: 'Gym Holiday Notice',
      message: 'Dear members, our gym will remain closed on Sunday for deep sanitization and equipment maintenance. We resume normal schedule on Monday morning at 6:00 AM.',
    },
    {
      label: 'Festival Offer',
      category: 'offer',
      title: 'Special Festival Membership Deal',
      message: 'Celebrate this festive season with your fitness goals! Renew or upgrade your membership this week and enjoy an exclusive 15% discount on all quarterly & annual plans.',
    },
    {
      label: 'Timing Update',
      category: 'general',
      title: 'Updated Gym Working Hours',
      message: 'Starting tomorrow, our gym will open earlier at 5:30 AM for morning batches. Evening timings remain 5:00 PM to 10:00 PM. Stay strong and keep training!',
    },
  ];

  const applyTemplate = (tpl) => {
    setFormData((prev) => ({
      ...prev,
      title: tpl.title,
      message: tpl.message,
      category: tpl.category,
    }));
    setFieldErrors({});
  };

  const broadcastMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/notifications/broadcast', payload);
      return res.data;
    },
    onSuccess: (data) => {
      setBroadcastResult(data);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const resetModal = () => {
    setFormData({
      title: '',
      message: '',
      targetAudience: 'all',
      category: 'general',
    });
    setFieldErrors({});
    setBroadcastResult(null);
    setCopiedAll(false);
    setCopiedMsg(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (broadcastMutation.isPending) return;
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Please enter an alert title';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Please enter your announcement message';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    broadcastMutation.mutate(formData);
  };

  const handleCopyAllPhones = () => {
    if (!broadcastResult?.recipientQueue) return;
    const phoneList = broadcastResult.recipientQueue
      .map((r) => r.phone)
      .filter(Boolean)
      .join(', ');
    navigator.clipboard.writeText(phoneList);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  const handleCopyMessage = () => {
    const msg = broadcastResult?.broadcast?.message || formData.message;
    if (msg) {
      navigator.clipboard.writeText(msg);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  const sendSingleMemberWhatsApp = async (member) => {
    if (member.whatsappUrl) {
      window.open(member.whatsappUrl, '_blank', 'noopener,noreferrer');
    }

    const broadcastId = broadcastResult?.broadcast?._id;
    if (broadcastId && member.memberId) {
      try {
        await apiClient.post(`/notifications/broadcast/${broadcastId}/send-member`, {
          memberId: member.memberId,
        });
      } catch (err) {
        console.error('Failed to update member broadcast status:', err);
      }
    }

    setBroadcastResult((prev) => {
      if (!prev) return prev;
      const updatedQueue = prev.recipientQueue.map((r) =>
        r.memberId === member.memberId
          ? { ...r, dispatched: true, dispatchVia: 'direct_link' }
          : r
      );
      return {
        ...prev,
        recipientQueue: updatedQueue,
        sentDirectCount: updatedQueue.filter((r) => r.dispatched).length,
      };
    });

    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const handleOpenNextPending = () => {
    const nextPending = broadcastResult?.recipientQueue?.find((r) => !r.dispatched && r.phone);
    if (nextPending) {
      sendSingleMemberWhatsApp(nextPending);
    }
  };

  if (!isOpen) return null;

  const pendingCount =
    (broadcastResult?.recipientQueue?.length || 0) -
    (broadcastResult?.recipientQueue?.filter((r) => r.dispatched).length || 0);

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 sm:py-5 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center shadow-xs">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">
              {existingBroadcast ? 'Broadcast Dispatch Status' : 'Send Member Broadcast Alert'}
            </h3>
            <p className="text-xs text-gray-500">
              Only delivered to members of <span className="font-semibold text-gray-800">{gym?.name || 'your gym'}</span>
            </p>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      {broadcastResult ? (
        /* Success & Dispatch Queue View */
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-4 sm:p-6 space-y-5 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h4 className="font-bold text-sm">
                {existingBroadcast ? 'Broadcast Recipient Status' : 'Broadcast Alert Successfully Created!'}
              </h4>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Announcement <strong>"{formData.title || broadcastResult.broadcast?.title}"</strong> has been recorded for{' '}
              <strong>{broadcastResult.totalRecipients} members</strong>.
              {broadcastResult.sentDirectCount > 0 ? (
                <span className="block mt-1 font-semibold text-emerald-700">
                  🚀 {broadcastResult.sentDirectCount} member(s) received direct WhatsApp delivery!
                </span>
              ) : (
                <span className="block mt-1 text-emerald-700">
                  📱 Direct WhatsApp links are prepared below for instant 1-click dispatching.
                </span>
              )}
            </p>
          </div>

          {/* Action bar for WhatsApp Dispatch */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gray-50 rounded-2xl border border-gray-200">
            <div>
              <p className="font-bold text-gray-800 text-xs">
                {broadcastResult.membersWithPhone} Member(s) with Mobile Numbers
              </p>
              <p className="text-[11px] text-gray-500">
                {pendingCount > 0
                  ? `${pendingCount} pending to dispatch. Click 'Send Next' or click Send WhatsApp on each.`
                  : 'All recipients have been dispatched!'}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {pendingCount > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                  onClick={handleOpenNextPending}
                >
                  Send Next ({pendingCount} left)
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                leftIcon={copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopyMessage}
              >
                {copiedMsg ? 'Message Copied!' : 'Copy Text'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopyAllPhones}
              >
                {copiedAll ? 'Numbers Copied!' : 'Copy Numbers'}
              </Button>
            </div>
          </div>

          {/* Recipient Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Member Dispatch Queue ({broadcastResult.recipientQueue?.length || 0})
              </p>
              <span className="text-[11px] text-gray-500">
                {broadcastResult.recipientQueue?.filter((r) => r.dispatched).length || 0} / {broadcastResult.recipientQueue?.length || 0} Sent
              </span>
            </div>

            <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl max-h-72 overflow-y-auto bg-white">
              {broadcastResult.recipientQueue?.map((member) => (
                <div
                  key={member.memberId || member._id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-gray-900 text-xs">{member.name}</p>
                      {member.dispatched ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Sent</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Pending
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 font-mono">
                      {member.phone || 'No phone'} • {member.memberCode || 'Member'} [{member.status || 'active'}]
                    </p>
                  </div>

                  {member.phone ? (
                    <button
                      type="button"
                      onClick={() => sendSingleMemberWhatsApp(member)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition shadow-xs ${
                        member.dispatched
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-[#25D366] hover:bg-[#20ba5a] text-white'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{member.dispatched ? 'Resend' : 'Send WhatsApp'}</span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </button>
                  ) : (
                    <span className="text-[11px] text-gray-400 italic">No phone</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex justify-end shrink-0">
          <Button variant="primary" size="md" onClick={handleClose}>
            Done & Close
          </Button>
        </div>
      </div>
      ) : (
        /* Broadcast Composition Form */
        <form noValidate onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain">
            {broadcastMutation.isError && (
              <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                <span>
                  {broadcastMutation.error?.response?.data?.message ||
                    broadcastMutation.error?.message ||
                    'Failed to send broadcast alert'}
                </span>
              </div>
            )}

          {/* Target Audience Filter & Live Counter */}
          <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-bold text-gray-800 text-xs flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#FF7A00]" />
                <span>Select Target Audience in {gym?.name || 'Your Gym'}</span>
              </label>

              <span className="text-[11px] font-semibold text-gray-600">
                {isLoadingCount ? (
                  'Counting members...'
                ) : (
                  <>
                    Reaches: <strong className="text-[#FF7A00]">{audienceData?.totalMembers || 0} members</strong>
                    {audienceData?.membersWithPhone !== undefined && (
                      <span className="text-gray-400 ml-1">({audienceData.membersWithPhone} with phone)</span>
                    )}
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'All Members' },
                { id: 'active', label: 'Active Only' },
                { id: 'expired', label: 'Expired Only' },
                { id: 'pending', label: 'Pending / Due' },
              ].map((aud) => (
                <button
                  type="button"
                  key={aud.id}
                  onClick={() => setFormData({ ...formData, targetAudience: aud.id })}
                  className={`py-2 px-3 rounded-xl font-bold text-xs transition border text-center ${
                    formData.targetAudience === aud.id
                      ? 'bg-[#171717] text-white border-[#171717] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {aud.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1.5">Alert Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setFormData({ ...formData, category: cat.id })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    formData.category === cat.id
                      ? `${cat.color} ring-2 ring-[#FF7A00]`
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Preset Templates */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">
              Quick Suggestions (Click to fill):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quickTemplates.map((tpl, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => applyTemplate(tpl)}
                  className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-medium transition"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alert Title Input */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Alert Title *</label>
            <input
              type="text"
              placeholder="e.g. Gym Holiday Notice or Special Batch Tomorrow"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: '' }));
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl border outline-none transition-colors text-xs sm:text-sm ${
                fieldErrors.title
                  ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                  : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
              }`}
            />
            {fieldErrors.title && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Alert Message Textarea */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Announcement Message *</label>
            <textarea
              rows={4}
              placeholder="Type your alert or notification message here. It will be sent with your gym branding and contact info..."
              value={formData.message}
              onChange={(e) => {
                setFormData({ ...formData, message: e.target.value });
                if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: '' }));
              }}
              className={`w-full p-3.5 rounded-xl border outline-none transition-colors text-xs leading-relaxed ${
                fieldErrors.message
                  ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                  : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
              }`}
            />
            {fieldErrors.message && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.message}
              </p>
            )}
          </div>

          {/* Dynamic Preview */}
          {formData.title && formData.message && (
            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                Message Preview
              </span>
              <div className="text-[11px] text-gray-800 bg-white p-3 rounded-xl border border-gray-100 whitespace-pre-line font-sans">
                <span className="font-bold text-[#FF7A00]">📢 Announcement from {gym?.name || 'Your Gym'}</span>
                {'\n\n'}
                <strong className="text-gray-900">{formData.title}</strong>
                {'\n\n'}
                {formData.message}
                {'\n\n'}
                <span className="text-gray-500 text-[10px]">— Team {gym?.name || 'Your Gym'} {gym?.phone ? `(${gym.phone})` : ''}</span>
              </div>
            </div>
          )}

          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <Button type="button" variant="secondary" size="md" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon={<Send className="w-4 h-4" />}
              isLoading={broadcastMutation.isPending}
            >
              Send Broadcast Alert
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default SendBroadcastModal;
