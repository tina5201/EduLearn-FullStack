// =============================================================================
// SIDEBAR – Dashboard sidebar navigation (role-based)
// =============================================================================
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, Users, BarChart2, Settings,
  Video, MessageSquare, Bell, CreditCard, PlusCircle,
  GraduationCap, ClipboardList, TrendingUp
} from 'lucide-react';
import { cn } from '../../utils/cn';
import type { UserRole } from '../../types';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}

interface SidebarProps {
  role: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({ role }) => {
  const location = useLocation();

  const adminLinks: NavItem[] = [
    { to: '/admin', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard' },
    { to: '/admin/users', icon: <Users className="w-4 h-4" />, label: 'Users' },
    { to: '/admin/courses', icon: <BookOpen className="w-4 h-4" />, label: 'Courses' },
    { to: '/admin/enrollments', icon: <ClipboardList className="w-4 h-4" />, label: 'Enrollments' },
    { to: '/admin/payments', icon: <CreditCard className="w-4 h-4" />, label: 'Payments' },
    { to: '/admin/live-sessions', icon: <Video className="w-4 h-4" />, label: 'Live Sessions' },
    { to: '/admin/analytics', icon: <BarChart2 className="w-4 h-4" />, label: 'Analytics' },
    { to: '/settings', icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  ];

  const instructorLinks: NavItem[] = [
    { to: '/instructor', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard' },
    { to: '/instructor/courses', icon: <BookOpen className="w-4 h-4" />, label: 'My Courses' },
    { to: '/instructor/courses/new', icon: <PlusCircle className="w-4 h-4" />, label: 'Create Course' },
    { to: '/instructor/live-sessions', icon: <Video className="w-4 h-4" />, label: 'Live Sessions' },
    { to: '/instructor/students', icon: <GraduationCap className="w-4 h-4" />, label: 'Students' },
    { to: '/instructor/earnings', icon: <TrendingUp className="w-4 h-4" />, label: 'Earnings' },
    { to: '/settings', icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  ];

  const studentLinks: NavItem[] = [
    { to: '/student', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard' },
    { to: '/student/my-courses', icon: <BookOpen className="w-4 h-4" />, label: 'My Courses' },
    { to: '/courses', icon: <GraduationCap className="w-4 h-4" />, label: 'Browse Courses' },
    { to: '/live-sessions', icon: <Video className="w-4 h-4" />, label: 'Live Classes' },
    { to: '/student/progress', icon: <BarChart2 className="w-4 h-4" />, label: 'Progress' },
    { to: '/student/discussions', icon: <MessageSquare className="w-4 h-4" />, label: 'Discussions' },
    { to: '/notifications', icon: <Bell className="w-4 h-4" />, label: 'Notifications' },
    { to: '/student/payments', icon: <CreditCard className="w-4 h-4" />, label: 'Payments' },
    { to: '/settings', icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  ];

  const links = role === 'admin' ? adminLinks : role === 'instructor' ? instructorLinks : studentLinks;

  const isActive = (to: string) => {
    if (to === '/admin' || to === '/instructor' || to === '/student') {
      return location.pathname === to;
    }
    return location.pathname.startsWith(to);
  };

  return (
    <aside className="w-56 shrink-0 hidden lg:block">
      <nav className="sticky top-24 space-y-1">
        {links.map(item => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              isActive(item.to)
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
          >
            <span className={isActive(item.to) ? 'text-white' : 'text-slate-400'}>
              {item.icon}
            </span>
            {item.label}
            {item.badge !== undefined && item.badge > 0 && (
              <span className="ml-auto w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {item.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </aside>
  );
};
