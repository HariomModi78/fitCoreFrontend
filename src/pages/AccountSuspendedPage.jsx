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
    <div className="min-h-screen bg-[#0F1117] text-white flex flex-col justify-center items-center px-4 py-12 selection:bg-red-500 selection:text-white">
      <div className="max-w-lg w-full bg-[#161922] border border-red-500/25 rounded-3xl p-8 sm:p-10 shadow-2xl shadow-red-950/40 text-center space-y-6 relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent" />

        {/* Suspended Icon */}
        <div className="w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-500 shadow-xl shadow-red-500/15">
          <AlertOctagon className="w-10 h-10" />
        </div>

        {/* Header & Status Pill */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" /> Workspace Suspended
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Access to {gymName} is Suspended
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 leading-relaxed max-w-sm mx-auto">
            This gym workspace has been suspended by the platform administration. All management features and active records are currently on hold.
          </p>
        </div>

        {/* Tenant Information Card */}
        <div className="bg-[#1C202C] rounded-2xl p-4 border border-gray-800 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
            <span className="text-gray-400">Gym Name:</span>
            <span className="font-bold text-white">{gymName}</span>
          </div>
          {gymSlug && (
            <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
              <span className="text-gray-400">Gym Slug:</span>
              <span className="font-mono text-indigo-400">/{gymSlug}</span>
            </div>
          )}
          <div className="flex items-center justify-between py-1">
            <span className="text-gray-400">Registered Email:</span>
            <span className="font-mono text-gray-300">{ownerEmail}</span>
          </div>
        </div>

        {/* Super Admin Control Quick-Action */}
        {user?.isSuperAdmin && (
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl text-xs flex items-center justify-between text-indigo-300">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-400" />
              <span className="font-semibold">Super Admin Notice</span>
            </div>
            <Link
              to="/superadmin/gyms"
              className="font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1 rounded-lg transition"
            >
              Unsuspend Gym →
            </Link>
          </div>
        )}

        {/* Notice Info */}
        <p className="text-[11px] text-gray-500 leading-normal">
          Suspension can occur due to an overdue SaaS subscription or an administrative lock. To re-activate your gym workspace and member services, please contact support.
        </p>

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          <a
            href={waSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs rounded-xl transition shadow-lg shadow-emerald-900/30"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Contact Support on WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 ml-1 opacity-80" />
          </a>

          <a
            href="mailto:support@fitcore.app?subject=Reactivate%20Suspended%20Gym%20Account"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold text-xs rounded-xl transition border border-gray-700"
          >
            <Mail className="w-4 h-4 text-gray-400" />
            <span>Email Platform Support (support@fitcore.app)</span>
          </a>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-white transition flex items-center justify-center gap-1.5 pt-2"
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
