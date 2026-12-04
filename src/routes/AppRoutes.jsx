import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import TermsPage from '../pages/TermsPage';
import PrivacyPage from '../pages/PrivacyPage';
import OnboardingPage from '../pages/OnboardingPage';
import ProtectedRoute from './ProtectedRoute';
import PermissionRoute from './PermissionRoute';
import SuperAdminRoute from './SuperAdminRoute';
import AccessDeniedPage from '../pages/AccessDeniedPage';
import DashboardLayout from '../components/layout/DashboardLayout';
import SuperAdminLayout from '../components/layout/SuperAdminLayout';
import SuperAdminDashboardPage from '../pages/superadmin/SuperAdminDashboardPage';
import SuperAdminGymsPage from '../pages/superadmin/SuperAdminGymsPage';
import SuperAdminPlansPage from '../pages/superadmin/SuperAdminPlansPage';
import SuperAdminCouponsPage from '../pages/superadmin/SuperAdminCouponsPage';
import SuperAdminCheckoutLeadsPage from '../pages/superadmin/SuperAdminCheckoutLeadsPage';
import SuperAdminUsersPage from '../pages/superadmin/SuperAdminUsersPage';
import SuperAdminAuditLogsPage from '../pages/superadmin/SuperAdminAuditLogsPage';
import DashboardPage from '../pages/DashboardPage';
import MembersPage from '../pages/MembersPage';
import PlansPage from '../pages/PlansPage';
import PaymentsPage from '../pages/PaymentsPage';
import ExpensesPage from '../pages/ExpensesPage';
import ReportsPage from '../pages/ReportsPage';
import StaffPage from '../pages/StaffPage';
import NotificationsPage from '../pages/NotificationsPage';
import SettingsPage from '../pages/SettingsPage';
import SaaSCheckoutPage from '../pages/SaaSCheckoutPage';
import NotFoundPage from '../pages/NotFoundPage';

export const AppRoutes = () => {
  return (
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
  );
};

export default AppRoutes;
