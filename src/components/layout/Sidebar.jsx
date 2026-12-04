import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  CreditCard,
  Receipt,
  BarChart2,
  UserCheck,
  Bell,
  Settings,
  ChevronDown,
  LogOut,
  X,
  Layers,
  Shield,
  Smartphone,
  Building2,
  Plus,
  Check,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';

// Exact FitCore Brand Barbell Icon from Reference Designs
export const FitCoreLogoIcon = ({ className = 'w-7 h-7 text-[#FF7A00]' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Center connecting bar */}
    <rect x="9" y="14.5" width="14" height="3" rx="1.5" />
    {/* Inner heavy plates */}
    <rect x="7" y="10" width="2.5" height="12" rx="1.2" />
    <rect x="22.5" y="10" width="2.5" height="12" rx="1.2" />
    {/* Outer plates */}
    <rect x="3.5" y="12" width="2.5" height="8" rx="1.2" />
    <rect x="26" y="12" width="2.5" height="8" rx="1.2" />
  </svg>
);

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: Home },
  { name: 'Members', path: '/members', icon: Users, permission: 'view_members' },
  { name: 'Membership Plans', path: '/membership-plans', icon: Layers, permission: 'manage_memberships' },
  { name: 'Payments', path: '/payments', icon: CreditCard, permission: 'record_payments' },
  { name: 'Expenses', path: '/expenses', icon: Receipt, permission: 'manage_expenses' },
  { name: 'Reports', path: '/reports', icon: BarChart2, permission: 'view_reports' },
  { name: 'Staff', path: '/staff', icon: UserCheck, requireOwner: true },
  { name: 'Notifications', path: '/notifications', icon: Bell, hasDynamicBadge: true },
  { name: 'Settings', path: '/settings', icon: Settings, requireOwner: true },
];

export const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const {
    user,
    gym,
    memberships = [],
    logout,
    isOwner,
    hasPermission,
    role,
    switchGym,
    createGymBranch,
  } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [addBranchOpen, setAddBranchOpen] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCity, setNewBranchCity] = useState('');
  const [branchError, setBranchError] = useState('');
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);

  // Listen for PWA browser install prompt
  React.useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstallable(false);
        setDeferredPrompt(null);
      }
    } else {
      // Trigger the interactive install popup
      window.dispatchEvent(new CustomEvent('fitcore-show-install-prompt'));
    }
  };

  // Lock body scroll and prevent viewport shifts on mobile when sidebar drawer is open
  React.useEffect(() => {
    if (!isOpen) return;

    const isMobile = window.innerWidth < 1024;
    if (!isMobile) return;

    const originalOverflow = document.body.style.overflow;
    const originalOverscroll = document.body.style.overscrollBehavior;
    const originalTouchAction = document.body.style.touchAction;

    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    document.body.style.touchAction = 'none';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.overscrollBehavior = originalOverscroll;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [isOpen]);

  const visibleNavItems = navItems.filter((item) => {
    if (item.requireOwner && !isOwner) return false;
    if (item.permission && !hasPermission(item.permission)) return false;
    return true;
  });

  // Fetch SaaS subscription status so the Upgrade card only appears when near expiry (<= 7 days) or expired
  const { data: saasStatus } = useQuery({
    queryKey: ['saasStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/status');
      return res.data;
    },
    enabled: isOwner,
    staleTime: 2 * 60 * 1000,
  });

  const showUpgradeCard =
    isOwner &&
    !!saasStatus &&
    (saasStatus.isExpired || (typeof saasStatus.daysLeft === 'number' && saasStatus.daysLeft <= 7));

  // Dynamic notification count (shares cache with Header without duplicate refetching)
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications');
      return res.data;
    },
    staleTime: 60 * 1000,
  });

  const unreadCount = notifData?.unreadCount ?? 3;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity overscroll-none touch-none"
          style={{
            height: '100dvh',
            minHeight: '100dvh',
          }}
          onClick={onClose}
          onTouchMove={(e) => e.preventDefault()}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 lg:z-30 w-64 bg-[#171717] text-white flex flex-col justify-between transition-transform duration-300 ease-in-out border-r border-neutral-800/80 shadow-2xl lg:shadow-none select-none overscroll-contain touch-pan-y',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{
          height: '100dvh',
          maxHeight: '100dvh',
          minHeight: '100dvh',
          top: 0,
          bottom: 0,
        }}
      >
        {/* Top Section: Logo & Nav items */}
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Brand Logo Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0">
            <div
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => navigate('/')}
            >
              <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0 group-hover:border-[#FF7A00]/50 transition-colors">
                <FitCoreLogoIcon className="w-6 h-6 text-[#FF7A00]" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-white block leading-tight">
                  Fit<span className="text-[#FF7A00]"> Core</span>
                </span>
                <span className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase block mt-0.5">
                  Stronger Together
                </span>
              </div>
            </div>

            {/* Close button on mobile drawer */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-neutral-800 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Gym Branch Switcher (for multi-branch owners or multi-gym staff) */}
          {(isOwner || memberships.length > 1) && (
            <div className="px-3.5 pb-3 relative shrink-0">
              <button
                type="button"
                onClick={() => setBranchMenuOpen((o) => !o)}
                className="w-full px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800/90 border border-neutral-800 flex items-center justify-between gap-2 transition text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Building2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-400 uppercase font-bold block leading-none">
                      Active Branch
                    </span>
                    <span className="text-xs font-bold text-white truncate block mt-0.5">
                      {gym?.name || 'My Gym'}
                    </span>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform',
                    branchMenuOpen && 'rotate-180'
                  )}
                />
              </button>

              {branchMenuOpen && (
                <div className="absolute left-3.5 right-3.5 top-full mt-1 bg-[#222222] border border-neutral-700 rounded-2xl p-1.5 shadow-2xl z-50 text-xs space-y-1">
                  <div className="max-h-44 overflow-y-auto space-y-0.5">
                    {memberships.map((m) => {
                      const g = m.gym;
                      if (!g?._id) return null;
                      const isCurrent = g._id === gym?._id;
                      return (
                        <button
                          key={g._id}
                          type="button"
                          onClick={() => {
                            setBranchMenuOpen(false);
                            if (!isCurrent) {
                              switchGym(g._id);
                              onClose?.();
                              navigate('/dashboard');
                            }
                          }}
                          className={cn(
                            'w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition',
                            isCurrent
                              ? 'bg-[#FF7A00]/15 text-[#FF7A00] font-bold'
                              : 'text-gray-300 hover:bg-neutral-800 hover:text-white'
                          )}
                        >
                          <span className="truncate">{g.name}</span>
                          {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {isOwner && !user?.isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setBranchMenuOpen(false);
                        setBranchError('');
                        setNewBranchName('');
                        setNewBranchCity('');
                        setAddBranchOpen(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl border-t border-neutral-800 text-[#FF7A00] hover:bg-neutral-800 font-bold flex items-center gap-1.5 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Branch</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigation Items */}
          <nav className="px-3.5 py-1 space-y-1 overflow-y-auto flex-1 min-h-0 overscroll-contain sidebar-scrollbar">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const badge = item.hasDynamicBadge ? (unreadCount > 0 ? unreadCount : null) : null;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 group',
                      isActive
                        ? 'bg-[#FF7A00] text-white shadow-sm'
                        : 'text-gray-300 hover:text-white hover:bg-neutral-800/70'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3.5">
                        <Icon
                          className={cn(
                            'w-4 h-4 transition-transform group-hover:scale-110',
                            isActive ? 'text-white stroke-[2.2]' : 'text-gray-400 group-hover:text-white stroke-[1.8]'
                          )}
                        />
                        <span className="tracking-wide">{item.name}</span>
                      </div>

                      {badge && (
                        <span
                          className={cn(
                            'min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] font-bold leading-none shrink-0',
                            isActive
                              ? 'bg-white text-[#FF7A00]'
                              : 'bg-[#FF7A00] text-white'
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}

            {/* Privileged Super Admin Access entry */}
            {user?.isSuperAdmin && (
              <div className="pt-3 mt-2 border-t border-neutral-800">
                <NavLink
                  to="/superadmin/dashboard"
                  onClick={onClose}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-xs bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 border border-indigo-500/30 transition group"
                >
                  <div className="flex items-center gap-3">
                    <Shield className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
                    <span>Super Admin Portal</span>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase bg-indigo-500/30 text-indigo-300 px-1.5 py-0.5 rounded">
                    Admin
                  </span>
                </NavLink>
              </div>
            )}
          </nav>
        </div>

        {/* Bottom Section: Upgrade Card & User Profile */}
        <div
          className="p-3.5 space-y-2.5 border-t border-neutral-800/80 bg-[#171717] shrink-0"
          style={{
            paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Install Fit Core App (PWA Standalone Web App Prompt) */}
          {isInstallable && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-neutral-800 to-neutral-850 hover:from-neutral-750 hover:to-neutral-800 text-white text-xs font-bold flex items-center justify-center gap-2 border border-neutral-700/70 transition shadow-xs active:scale-[0.98]"
            >
              <Smartphone className="w-4 h-4 text-[#FF7A00]" />
              <span>Install Fit Core App</span>
            </button>
          )}
          {/* Upgrade to Pro Card: Only shown to Gym Owner when subscription is expired or within 7 days of expiry */}
          {showUpgradeCard && (
            <div className="bg-[#1F1F1F] rounded-2xl p-3.5 text-center border border-neutral-800 relative overflow-hidden group">
              <div className="w-9 h-9 rounded-xl bg-neutral-800/90 mx-auto mb-2 flex items-center justify-center text-[#FF7A00] shadow-inner group-hover:scale-105 transition-transform">
                <FitCoreLogoIcon className="w-5 h-5 text-[#FF7A00]" />
              </div>

              <h4 className="text-xs font-extrabold text-white tracking-wide">Upgrade to Pro</h4>
              <p className="text-[11px] text-gray-400 mt-0.5 mb-2.5 leading-snug px-1">
                Unlock advanced analytics & features.
              </p>

              <button
                onClick={() => {
                  onClose?.();
                  navigate('/settings?tab=saas');
                }}
                className="w-full py-2 px-3 rounded-xl bg-[#FF7A00] hover:bg-[#E66E00] text-white text-xs font-bold transition-all duration-200 shadow-sm active:scale-[0.98]"
              >
                Upgrade Plan
              </button>
            </div>
          )}

          {/* User Profile Bar */}
          <div className="relative">
            <div
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center justify-between p-2 rounded-xl hover:bg-neutral-800/60 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-full bg-neutral-700 flex items-center justify-center text-xs font-bold text-white overflow-hidden ring-1 ring-neutral-600 shrink-0">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <span>{user?.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                <div className="text-left truncate">
                  <p className="text-xs font-bold text-white truncate leading-tight">
                    {user?.name || 'Rahul Sharma'}
                  </p>
                  <p className="text-[10px] text-gray-400 truncate mt-0.5">
                    {user?.isSuperAdmin ? 'Platform Admin' : isOwner ? 'Gym Owner' : 'Staff Member'}
                  </p>
                </div>
              </div>

              <ChevronDown
                className={cn(
                  'w-4 h-4 text-gray-400 transition-transform duration-200',
                  userMenuOpen && 'rotate-180 text-white'
                )}
              />
            </div>

            {/* Profile Popup Menu */}
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#222222] border border-neutral-700 rounded-2xl p-2 shadow-xl animate-in fade-in slide-in-from-bottom-2 z-50 text-xs">
                <div className="px-3 py-2 border-b border-neutral-800">
                  <p className="text-[10px] uppercase font-bold text-gray-400">Current Gym</p>
                  <p className="text-xs font-bold text-white truncate">{gym?.name || 'My Gym'}</p>
                </div>
                {isOwner && (
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onClose?.();
                      navigate('/settings');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-neutral-800 transition-colors flex items-center gap-2 mt-1"
                  >
                    <Settings className="w-3.5 h-3.5 text-gray-400" />
                    <span>Gym Settings</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-neutral-800 transition-colors flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5 text-red-400" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Add New Gym Branch Modal */}
      {addBranchOpen && (
        <div
          onClick={() => setAddBranchOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 text-[#171717]"
          >
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#171717] text-[#FF7A00] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">Add New Gym Branch</h3>
                  <p className="text-xs text-gray-500">Manage multiple branches from one account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddBranchOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBranchError('');
                if (!newBranchName.trim()) {
                  setBranchError('Please enter a branch / gym name.');
                  return;
                }
                setIsCreatingBranch(true);
                try {
                  await createGymBranch({
                    name: newBranchName.trim(),
                    address: newBranchCity.trim() ? { city: newBranchCity.trim() } : {},
                  });
                  setAddBranchOpen(false);
                  onClose?.();
                  navigate('/dashboard');
                } catch (err) {
                  setBranchError(err.response?.data?.message || err.message || 'Failed to create branch');
                } finally {
                  setIsCreatingBranch(false);
                }
              }}
              className="p-5 space-y-4 text-xs"
            >
              {branchError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
                  {branchError}
                </div>
              )}

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Branch / Gym Name *</label>
                <input
                  type="text"
                  placeholder="e.g. FitCore Bandra Branch"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">City (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai"
                  value={newBranchCity}
                  onChange={(e) => setNewBranchCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                Note: Free trial applies once per owner account. Additional branches require an active SaaS subscription.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddBranchOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingBranch}
                  className="px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E66E00] text-white font-bold disabled:opacity-50"
                >
                  {isCreatingBranch ? 'Creating...' : 'Create Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
