import React, { useState } from 'react';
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
  Megaphone,
} from 'lucide-react';
import Button from '../components/ui/Button';
import SendBroadcastModal from '../components/modals/SendBroadcastModal';
import apiClient from '../api/apiClient';
import { useAuth } from '../context/AuthContext';

export const NotificationsPage = () => {
  const queryClient = useQueryClient();
  const { isOwner, hasPermission } = useAuth();
  const canSendNotifications = isOwner || hasPermission('send_notifications');
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [selectedBroadcast, setSelectedBroadcast] = useState(null);

  const { data: notifResponse, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications');
      return res.data;
    },
    staleTime: 60 * 1000,
    refetchInterval: 120 * 1000,
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch('/notifications/all/read');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markSingleReadMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const triggerScanMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/notifications/trigger-reminders');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const notifications = notifResponse?.notifications || [];
  const unreadCount = notifResponse?.unreadCount || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#171717] flex flex-wrap items-center gap-2">
            <span>Notifications & Expiry Alerts</span>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FF7A00] text-white shrink-0">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Automated member renewal alerts, WhatsApp dispatch triggers, and system activity logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canSendNotifications && (
            <>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 sm:flex-initial justify-center"
                leftIcon={<Megaphone className="w-4 h-4 shrink-0" />}
                onClick={() => {
                  setSelectedBroadcast(null);
                  setIsBroadcastModalOpen(true);
                }}
              >
                Send Broadcast Alert
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="flex-1 sm:flex-initial justify-center"
                leftIcon={
                  <RefreshCw
                    className={`w-3.5 h-3.5 shrink-0 ${triggerScanMutation.isPending ? 'animate-spin' : ''}`}
                  />
                }
                onClick={() => triggerScanMutation.mutate()}
                isLoading={triggerScanMutation.isPending}
              >
                Check Expiries Now
              </Button>
            </>
          )}

          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              className="w-full sm:w-auto justify-center"
              leftIcon={<CheckCheck className="w-4 h-4 shrink-0" />}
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
            const isBroadcast = n.type === 'broadcast';
            const isToday = n.daysLeft === 0;
            const waSent = n.whatsappStatus?.sent;

            return (
              <div
                key={n._id}
                className={`p-4 sm:p-5 flex flex-col md:flex-row md:items-start justify-between gap-3.5 md:gap-4 transition-colors ${
                  !n.isRead ? 'bg-[#FFF9F3]/60' : 'bg-white hover:bg-gray-50/50'
                }`}
              >
                <div className="flex items-start gap-3 sm:gap-3.5 flex-1 min-w-0">
                  {/* Icon */}
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isBroadcast
                        ? 'bg-purple-100 text-purple-700'
                        : isDue
                        ? 'bg-amber-100 text-amber-700'
                        : isExpiry
                        ? isToday
                          ? 'bg-red-100 text-red-600'
                          : 'bg-[#FF7A00]/15 text-[#FF7A00]'
                        : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {isBroadcast ? (
                      <Megaphone className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                    ) : isDue ? (
                      <IndianRupee className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : isExpiry ? (
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-gray-900 break-words">
                        {n.title}
                      </h4>

                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#FF7A00] shrink-0" title="Unread" />
                      )}

                      {isBroadcast && (
                        <>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200 whitespace-nowrap">
                            Member Broadcast ({n.recipientCount || 0} members)
                          </span>
                          {n.category && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700 capitalize whitespace-nowrap">
                              {n.category}
                            </span>
                          )}
                          {n.targetAudience && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-50 text-gray-600 border border-gray-200 capitalize whitespace-nowrap">
                              Audience: {n.targetAudience}
                            </span>
                          )}
                        </>
                      )}

                      {isDue && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                          Pending Due Alert
                        </span>
                      )}

                      {isExpiry && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            isToday
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isToday ? 'Expires Today' : `${n.daysLeft} Days Left`}
                        </span>
                      )}

                      {waSent ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border inline-flex items-center gap-1 whitespace-nowrap ${
                            n.whatsappStatus?.deliveryStatus === 'read'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : n.whatsappStatus?.deliveryStatus === 'delivered'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : n.whatsappStatus?.deliveryStatus === 'failed'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-3 h-3 shrink-0 ${
                              n.whatsappStatus?.deliveryStatus === 'read'
                                ? 'text-blue-600'
                                : n.whatsappStatus?.deliveryStatus === 'failed'
                                ? 'text-red-500'
                                : 'text-emerald-600'
                            }`}
                          />
                          <span className="capitalize">
                            WhatsApp {n.whatsappStatus?.deliveryStatus || 'Sent'}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs sm:text-[13px] text-gray-600 leading-relaxed font-normal whitespace-pre-line break-words">
                      {n.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-gray-400 pt-1">
                      {n.recipientPhone && (
                        <>
                          <span className="flex items-center gap-1 text-gray-600 font-mono font-medium">
                            <Phone className="w-3 h-3 text-gray-400 shrink-0" />
                            {n.recipientPhone}
                          </span>
                          <span>•</span>
                        </>
                      )}
                      <span>
                        {new Date(n.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </span>
                      <span>
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* WhatsApp & Read Action Buttons */}
                {( (isBroadcast && canSendNotifications) || !n.isRead ) && (
                  <div className="flex items-center justify-end gap-2 pt-2.5 md:pt-0 border-t md:border-t-0 border-gray-100 md:self-center shrink-0">
                    {isBroadcast && canSendNotifications && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBroadcast(n);
                          setIsBroadcastModalOpen(true);
                        }}
                        className="flex-1 md:flex-initial justify-center px-3.5 py-2 md:py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                        <span>WhatsApp Dispatch ({n.recipientCount || n.broadcastRecipients?.length || 0})</span>
                        <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
                      </button>
                    )}

                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markSingleReadMutation.mutate(n._id)}
                        className="p-2 md:p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0"
                        title="Mark as read"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Send Member Broadcast Alert Modal */}
      <SendBroadcastModal
        isOpen={isBroadcastModalOpen}
        onClose={() => {
          setIsBroadcastModalOpen(false);
          setSelectedBroadcast(null);
        }}
        existingBroadcast={selectedBroadcast}
      />
    </div>
  );
};

export default NotificationsPage;
