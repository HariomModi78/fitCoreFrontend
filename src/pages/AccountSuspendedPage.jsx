import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, MessageSquare, Mail, LogOut, AlertOctagon, ExternalLink, Shield } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export const AccountSuspendedPage = ({ gym, user }) => {
  const { logout } = useAuth();

  const gymName = gym?.name || 'Your Gym';
  const gymSlug = gym?.slug || '';
  const ownerEmail = user?.email || gym?.email || '';

  // WhatsApp support message
  const supportText = encodeURIComponent(
    `Hello FitCore Support, my gym workspace "${gymName}" (Slug: ${gymSlug}) has been suspended. Please assist me in restoring access.`
  );
  const waSupportUrl = `https://wa.me/919876543210?text=${supportText}`;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#171717] flex flex-col justify-center items-center px-4 py-8 sm:py-12 selection:bg-[#FF7A00] selection:text-white">
      <div className="max-w-lg w-full bg-white border border-gray-100 rounded-3xl p-6 sm:p-10 shadow-xl text-center space-y-6 relative overflow-hidden">
        {/* Top Accent Bar */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-red-500 via-[#FF7A00] to-red-500" />

        {/* Suspended Icon */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center mx-auto text-red-600 shadow-sm">
          <AlertOctagon className="w-8 h-8 sm:w-10 sm:h-10" />
        </div>

        {/* Header & Status Pill */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 text-[11px] font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Workspace Suspended
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#171717] break-words">
            Access to {gymName} is Suspended
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-sm mx-auto">
            This gym workspace has been suspended by the platform administration. All management features and active records are currently on hold.
          </p>
        </div>

        {/* Tenant Information Card */}
        <div className="bg-gray-50/90 rounded-2xl p-4 border border-gray-200/80 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3 py-1 border-b border-gray-200/70">
            <span className="text-gray-500 shrink-0">Gym Name</span>
            <span className="font-bold text-[#171717] truncate">{gymName}</span>
          </div>
          {gymSlug && (
            <div className="flex items-center justify-between gap-3 py-1 border-b border-gray-200/70">
              <span className="text-gray-500 shrink-0">Gym Slug</span>
              <span className="font-mono font-semibold text-[#FF7A00] truncate">/{gymSlug}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 py-1">
            <span className="text-gray-500 shrink-0">Registered Email</span>
            <span className="font-mono text-gray-700 truncate">{ownerEmail}</span>
          </div>
        </div>

        {/* Super Admin Control Quick-Action */}
        {user?.isSuperAdmin && (
          <div className="p-3 bg-orange-50/70 border border-orange-200 rounded-2xl text-xs flex flex-wrap items-center justify-between gap-2 text-[#171717]">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF7A00] shrink-0" />
              <span className="font-semibold">Super Admin Notice</span>
            </div>
            <Link
              to="/superadmin/gyms"
              className="font-bold text-white bg-[#FF7A00] hover:bg-[#E66E00] px-3 py-1.5 rounded-xl transition"
            >
              Unsuspend Gym →
            </Link>
          </div>
        )}

        {/* Notice Info */}
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Suspension can occur due to an overdue SaaS subscription or an administrative lock. To re-activate your gym workspace and member services, please contact support.
        </p>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <a
            href={waSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-sm"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Contact Support on WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80 shrink-0" />
          </a>

          <a
            href="mailto:support@fitcore.app?subject=Reactivate%20Suspended%20Gym%20Account"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-gray-50 text-[#171717] font-semibold text-xs sm:text-sm rounded-xl transition border border-gray-200 shadow-2xs"
          >
            <Mail className="w-4 h-4 text-gray-500 shrink-0" />
            <span>Email Platform Support (support@fitcore.app)</span>
          </a>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-[#171717] transition flex items-center justify-center gap-1.5 pt-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out of this Account</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountSuspendedPage;
