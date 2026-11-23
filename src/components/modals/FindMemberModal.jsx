import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X, Search, Phone, Calendar, ArrowRight, MessageSquare, User } from 'lucide-react';
import Badge from '../ui/Badge';
import apiClient from '../../api/apiClient';

export const FindMemberModal = ({ isOpen, onClose, onSelectMemberForPayment }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: membersRes, isLoading } = useQuery({
    queryKey: ['members', 'quick-search', searchTerm],
    queryFn: async () => {
      const res = await apiClient.get(`/members?search=${encodeURIComponent(searchTerm)}&limit=20`);
      return res.data;
    },
    enabled: isOpen,
  });

  const members = membersRes?.members || [];

  const handleWhatsApp = async (memberId) => {
    try {
      const res = await apiClient.get(`/notifications/member/${memberId}/whatsapp`);
      if (res.data?.whatsappUrl) {
        window.open(res.data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not launch WhatsApp');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[85vh]">
        {/* Search Header */}
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-gray-400 shrink-0 ml-1" />
          <input
            autoFocus
            type="text"
            placeholder="Search member by name, phone, or code (e.g. FG-0001)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent text-sm font-medium text-gray-900 outline-none placeholder:text-gray-400"
          />
          <button
            onClick={() => {
              setSearchTerm('');
              onClose();
            }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1 text-xs">
          {isLoading ? (
            <div className="p-8 text-center text-gray-400">Searching database...</div>
          ) : members.length === 0 ? (
            <div className="p-8 text-center text-gray-400 space-y-2">
              <User className="w-8 h-8 mx-auto text-gray-300" />
              <p>No members found matching "{searchTerm}"</p>
            </div>
          ) : (
            members.map((m) => {
              const sub = m.currentSubscriptionId;
              const planName = sub?.planNameSnapshot || 'No Active Plan';
              const expiryDate = sub?.endDate
                ? new Date(sub.endDate).toLocaleDateString()
                : 'N/A';

              return (
                <div
                  key={m._id}
                  className="p-3.5 rounded-xl border border-gray-100 hover:border-[#FF7A00]/30 hover:bg-[#FFF5EB]/30 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-neutral-200 text-neutral-800 font-bold flex items-center justify-center shrink-0">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{m.name}</span>
                        <span className="font-mono text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          {m.memberCode}
                        </span>
                        <Badge
                          variant={
                            m.status === 'active'
                              ? 'active'
                              : m.status === 'expired'
                              ? 'expired'
                              : 'pending'
                          }
                        >
                          {m.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {m.phone}
                        </span>
                        <span>•</span>
                        <span>{planName}</span>
                        <span>•</span>
                        <span>Expires: {expiryDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {m.phone && (
                      <button
                        title="Send WhatsApp Renewal Message"
                        onClick={() => handleWhatsApp(m._id)}
                        className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      title="View Member"
                      onClick={() => {
                        onClose();
                        navigate('/members');
                      }}
                      className="p-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default FindMemberModal;
