import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PermissionRoute from './PermissionRoute';
import SuperAdminRoute from './SuperAdminRoute';

const LandingPage = lazy(() => import('../pages/LandingPage'));
const DashboardLayout = lazy(() => import('../components/layout/DashboardLayout'));
const SuperAdminLayout = lazy(() => import('../components/layout/SuperAdminLayout'));

const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const OnboardingPage = lazy(() => import('../pages/OnboardingPage'));
const AccessDeniedPage = lazy(() => import('../pages/AccessDeniedPage'));
const SuperAdminDashboardPage = lazy(() => import('../pages/superadmin/SuperAdminDashboardPage'));
const SuperAdminGymsPage = lazy(() => import('../pages/superadmin/SuperAdminGymsPage'));
const SuperAdminPlansPage = lazy(() => import('../pages/superadmin/SuperAdminPlansPage'));
const SuperAdminCouponsPage = lazy(() => import('../pages/superadmin/SuperAdminCouponsPage'));
const SuperAdminCheckoutLeadsPage = lazy(() => import('../pages/superadmin/SuperAdminCheckoutLeadsPage'));
const SuperAdminUsersPage = lazy(() => import('../pages/superadmin/SuperAdminUsersPage'));
const SuperAdminAuditLogsPage = lazy(() => import('../pages/superadmin/SuperAdminAuditLogsPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const MembersPage = lazy(() => import('../pages/MembersPage'));
const PlansPage = lazy(() => import('../pages/PlansPage'));
const PaymentsPage = lazy(() => import('../pages/PaymentsPage'));
const ExpensesPage = lazy(() => import('../pages/ExpensesPage'));
const ReportsPage = lazy(() => import('../pages/ReportsPage'));
const StaffPage = lazy(() => import('../pages/StaffPage'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const SaaSCheckoutPage = lazy(() => import('../pages/SaaSCheckoutPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

const PageLoader = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="min-h-screen flex items-center justify-center bg-[#F8F9FA]"
  >
    <div className="w-8 h-8 rounded-full border-4 border-gray-200 border-t-[#FF7A00] animate-spin" />
  </div>
);

export const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/access-denied" element={<AccessDeniedPage />} />

      {/* Super Admin Restricted Console (Strictly requires user.isSuperAdmin === true) */}
      <Route element={<SuperAdminRoute />}>
        <Route element={<SuperAdminLayout />}>
          <Route path="/superadmin/dashboard" element={<SuperAdminDashboardPage />} />
          <Route path="/superadmin/gyms" element={<SuperAdminGymsPage />} />
          <Route path="/superadmin/plans" element={<SuperAdminPlansPage />} />
          <Route path="/superadmin/coupons" element={<SuperAdminCouponsPage />} />
          <Route path="/superadmin/checkout-leads" element={<SuperAdminCheckoutLeadsPage />} />
          <Route path="/superadmin/users" element={<SuperAdminUsersPage />} />
          <Route path="/superadmin/audit-logs" element={<SuperAdminAuditLogsPage />} />
          <Route path="/superadmin" element={<Navigate to="/superadmin/dashboard" replace />} />
        </Route>
      </Route>

      {/* Protected Routes (Require real login) */}
      <Route element={<ProtectedRoute />}>
        {/* Onboarding Wizard & SaaS Checkout */}
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/saas-checkout" element={<SaaSCheckoutPage />} />

        {/* Gym Management Workspace Layout */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Member Management (view_members or manage_members) */}
          <Route element={<PermissionRoute permission="view_members" />}>
            <Route path="/members" element={<MembersPage />} />
          </Route>

          {/* Membership Plans */}
          <Route element={<PermissionRoute permission="manage_memberships" />}>
            <Route path="/membership-plans" element={<PlansPage />} />
          </Route>

          {/* Payments */}
          <Route element={<PermissionRoute permission="record_payments" />}>
            <Route path="/payments" element={<PaymentsPage />} />
          </Route>

          {/* Expenses */}
          <Route element={<PermissionRoute permission="manage_expenses" />}>
            <Route path="/expenses" element={<ExpensesPage />} />
          </Route>

          {/* Reports */}
          <Route element={<PermissionRoute permission="view_reports" />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          {/* Owner Only: Staff Management */}
          <Route element={<PermissionRoute requireOwner={true} />}>
            <Route path="/staff" element={<StaffPage />} />
          </Route>

          {/* Owner Only: Settings */}
          <Route element={<PermissionRoute requireOwner={true} />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Catch-all 404 */}
      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
