import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  Clock,
  CheckCircle2,
  Send,
  MessageSquare,
  AlertTriangle,
  RefreshCw,
  Phone,
  User,
  ExternalLink,
  IndianRupee,
} from 'lucide-react';
import Button from '../components/ui/Button';
import apiClient from '../api/apiClient';

export const NotificationsPage = () => {
  const queryClient = useQueryClient();

  const { data: notifResponse, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications');
      return res.data;
    },
    refetchInterval: 15000,
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch('/notifications/all/read');
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const markSingleReadMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const sendWhatsAppMutation = useMutation({
    mutationFn: async ({ id, whatsappUrl }) => {
      // 1. Open WhatsApp tab immediately
      if (whatsappUrl) {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      }
      // 2. Mark as sent on server
      const res = await apiClient.post(`/notifications/${id}/send-whatsapp`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const triggerScanMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/notifications/trigger-reminders');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const notifications = notifResponse?.notifications || [];
  const unreadCount = notifResponse?.unreadCount || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#171717] flex items-center gap-2">
            <span>Notifications & Expiry Alerts</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#FF7A00] text-white">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Automated member renewal alerts, WhatsApp dispatch triggers, and system activity logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              <RefreshCw
                className={`w-3.5 h-3.5 ${triggerScanMutation.isPending ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => triggerScanMutation.mutate()}
            isLoading={triggerScanMutation.isPending}
          >
            Check Expiries Now
          </Button>

          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="w-4 h-4" />}
              onClick={() => markAllReadMutation.mutate()}
            >
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-subtle divide-y divide-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <div className="w-6 h-6 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Scanning subscriptions & checking alerts...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-3">
            <Bell className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-700">No pending alerts</p>
            <p className="text-gray-400 max-w-sm mx-auto">
              FitCore automatically scans members according to your configured schedule (e.g. 5 days before, on expiry day). Upcoming expiry alerts will appear here.
            </p>
          </div>
        ) : (
          notifications.map((n) => {
            const isExpiry = n.type === 'expiry_reminder';
            const isDue = n.type === 'due_reminder';
            const isToday = n.daysLeft === 0;
            const waSent = n.whatsappStatus?.sent;

            return (
              <div
                key={n._id}
                className={`p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 transition-colors ${
                  !n.isRead ? 'bg-[#FFF9F3]/60' : 'bg-white hover:bg-gray-50/50'
                }`}
              >
                <div className="flex items-start gap-3.5 flex-1">
                  {/* Icon */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isDue
                        ? 'bg-amber-100 text-amber-700'
                        : isExpiry
                        ? isToday
                          ? 'bg-red-100 text-red-600'
                          : 'bg-[#FF7A00]/15 text-[#FF7A00]'
                        : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {isDue ? (
                      <IndianRupee className="w-5 h-5" />
                    ) : isExpiry ? (
                      <Clock className="w-5 h-5" />
                    ) : (
                      <Bell className="w-5 h-5" />
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900">{n.title}</h4>

                      {isDue && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          Pending Due Alert
                        </span>
                      )}

                      {isExpiry && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isToday
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isToday ? 'Expires Today' : `${n.daysLeft} Days Left`}
                        </span>
                      )}

                      {waSent ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>WhatsApp Sent</span>
                        </span>
                      ) : null}

                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#FF7A00] shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-gray-600 leading-relaxed font-normal">
                      {n.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400 pt-1">
                      {n.recipientPhone && (
                        <span className="flex items-center gap-1 text-gray-600 font-mono font-medium">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {n.recipientPhone}
                        </span>
                      )}
                      <span>•</span>
                      <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                      <span>
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Action Buttons */}
                <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                  {n.whatsappUrl ? (
                    <button
                      type="button"
                      disabled={sendWhatsAppMutation.isPending}
                      onClick={() =>
                        sendWhatsAppMutation.mutate({
                          id: n._id,
                          whatsappUrl: n.whatsappUrl,
                        })
                      }
                      className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm ${
                        waSent
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-[#25D366] text-white hover:bg-[#1EBE5D]'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{waSent ? 'Resend WhatsApp' : 'Send WhatsApp Alert'}</span>
                      <ExternalLink className="w-3 h-3 opacity-70" />
                    </button>
                  ) : null}

                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markSingleReadMutation.mutate(n._id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                      title="Mark as read"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
