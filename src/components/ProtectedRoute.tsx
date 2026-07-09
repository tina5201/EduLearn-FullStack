// =============================================================================
// PROTECTED ROUTE – Guards routes based on authentication and role
// =============================================================================
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: UserRole[];  // If provided, only these roles can access
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, roles }) => {
  const { user } = useAuthStore();
  const location = useLocation();

  // Not logged in → redirect to login with return URL
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Wrong role → redirect to their dashboard
  if (roles && !roles.includes(user.role)) {
    const dashboardMap = { admin: '/admin', instructor: '/instructor', student: '/student' };
    return <Navigate to={dashboardMap[user.role]} replace />;
  }

  return <>{children}</>;
};

/** Redirect already-authenticated users away from auth pages */
export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();

  if (user) {
    const dashboardMap = { admin: '/admin', instructor: '/instructor', student: '/student' };
    return <Navigate to={dashboardMap[user.role]} replace />;
  }

  return <>{children}</>;
};
