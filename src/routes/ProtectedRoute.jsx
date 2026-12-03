import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SaaSPaywall from '../components/saas/SaaSPaywall';
import AccountSuspendedPage from '../pages/AccountSuspendedPage';

export const ProtectedRoute = () => {
  const location = useLocation();
  const { isAuthenticated, isLoading, gym, user, updateGymData } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#FF7A00] border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-semibold text-gray-500">Checking authorization...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 1. Suspension barrier: If gym or user account is suspended by Super Admin, block all access
  const isSuspended =
    gym?.status === 'suspended' ||
    user?.status === 'suspended' ||
    gym?.saasStatus === 'suspended';

  if (isSuspended) {
    return <AccountSuspendedPage gym={gym} user={user} />;
  }

  if (gym && gym.onboardingCompleted === false && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  // Paywall check: If gym's SaaS subscription/trial has expired, display paywall barrier
  const now = new Date();
  const expiresAt = gym?.saasExpiresAt ? new Date(gym.saasExpiresAt) : null;
  const trialEndsAt = gym?.trialEndsAt ? new Date(gym.trialEndsAt) : null;
  const hasValidExpiresAt = Boolean(expiresAt && now <= expiresAt);
  const hasValidTrial = Boolean(
    (gym?.saasStatus === 'trial' || !expiresAt) && trialEndsAt && now <= trialEndsAt
  );
  const isSaaSExpired =
    !user?.isSuperAdmin &&
    Boolean(gym) &&
    (gym?.saasStatus === 'expired' || (!hasValidExpiresAt && !hasValidTrial));

  if (
    isSaaSExpired &&
    location.pathname !== '/onboarding' &&
    location.pathname !== '/saas-checkout'
  ) {
    return (
      <SaaSPaywall
        gym={gym}
        onRenewed={(data) => {
          if (data?.gym) {
            updateGymData(data.gym);
          }
        }}
      />
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
