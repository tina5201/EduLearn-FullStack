// Dashboard layout wrapping Sidebar + content area
import React from 'react';
import { Sidebar } from './Sidebar';
import type { UserRole } from '../../types';

interface DashboardLayoutProps {
  role: UserRole;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ role, children }) => {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          <Sidebar role={role} />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
};
