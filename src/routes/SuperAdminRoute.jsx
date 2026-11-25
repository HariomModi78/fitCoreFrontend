import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SuperAdminRoute = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-xs font-semibold text-gray-400">Verifying Super Admin clearance...</span>
      </div>
    );
  }

  // 1. Must be logged in
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 2. Strict Superadmin clearance
  if (!user?.isSuperAdmin) {
    // Strictly redirect unauthorized users to the Access Denied barrier
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
};

export default SuperAdminRoute;
