import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut, Lock } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export const AccessDeniedPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white flex flex-col justify-center items-center px-4 selection:bg-red-500 selection:text-white">
      <div className="max-w-md w-full bg-[#111827] border border-red-500/20 rounded-3xl p-8 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-500 shadow-lg shadow-red-500/10">
          <ShieldAlert className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" /> 403 Access Forbidden
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Super Admin Clearance Required
          </h1>
          <p className="text-xs text-gray-400 leading-relaxed">
            Your account <span className="font-semibold text-gray-200">({user?.email || 'Current User'})</span> is strictly restricted from viewing the FitCore Platform Super Admin console.
          </p>
        </div>

        <div className="p-3 bg-black/40 rounded-xl border border-gray-800 text-[11px] text-gray-400">
          Super Admin pages are restricted to platform operators. If you believe this is an error, please contact the system administrator.
        </div>

        <div className="space-y-2 pt-2">
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white border-none shadow-md shadow-indigo-600/20"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Return to Gym Dashboard
          </Button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2.5 text-xs font-semibold text-gray-400 hover:text-white transition flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Switch Account / Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccessDeniedPage;
