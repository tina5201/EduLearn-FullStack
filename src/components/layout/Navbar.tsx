// =============================================================================
// NAVBAR – Role-based navigation with more menu options
// =============================================================================
import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell, Menu, X, ChevronDown, User, Settings,
  LogOut, LayoutDashboard, GraduationCap, BookOpen,
  Video, MessageSquare, TrendingUp, CreditCard, Users,
  ShieldCheck
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { notificationsApi } from '../../lib/api';
import { cn } from '../../utils/cn';

// Nav links per role
const NAV_LINKS = {
  public: [
    { to: '/courses',       label: 'Courses',      icon: <BookOpen className="w-4 h-4" /> },
    { to: '/live-sessions', label: 'Live Classes',  icon: <Video className="w-4 h-4" /> },
  ],
  student: [
    { to: '/courses',              label: 'Courses',       icon: <BookOpen className="w-4 h-4" /> },
    { to: '/live-sessions',        label: 'Live Classes',  icon: <Video className="w-4 h-4" /> },
    { to: '/student',              label: 'Dashboard',     icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/student/my-courses',   label: 'My Courses',    icon: <GraduationCap className="w-4 h-4" /> },
    { to: '/student/progress',     label: 'Progress',      icon: <TrendingUp className="w-4 h-4" /> },
    { to: '/student/payments',     label: 'Payments',      icon: <CreditCard className="w-4 h-4" /> },
  ],
  instructor: [
    { to: '/courses',                   label: 'Browse',        icon: <BookOpen className="w-4 h-4" /> },
    { to: '/instructor',                label: 'Dashboard',     icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/instructor/courses',        label: 'My Courses',    icon: <GraduationCap className="w-4 h-4" /> },
    { to: '/instructor/live-sessions',  label: 'Live Sessions', icon: <Video className="w-4 h-4" /> },
    { to: '/live-sessions',             label: 'All Sessions',  icon: <Video className="w-4 h-4" /> },
  ],
  admin: [
    { to: '/admin',         label: 'Dashboard',  icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/admin/users',   label: 'Users',      icon: <Users className="w-4 h-4" /> },
    { to: '/admin/courses', label: 'Courses',    icon: <BookOpen className="w-4 h-4" /> },
    { to: '/courses',       label: 'Catalog',    icon: <GraduationCap className="w-4 h-4" /> },
    { to: '/live-sessions', label: 'Live',       icon: <Video className="w-4 h-4" /> },
  ],
};

export const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen]     = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef   = useRef<HTMLDivElement>(null);

  // Fetch notifications from API
  useEffect(() => {
    if (!user) { setNotifications([]); setUnreadCount(0); return; }
    notificationsApi.getAll()
      .then(data => {
        setNotifications(data.notifications.slice(0, 6));
        setUnreadCount(data.unreadCount);
      })
      .catch(() => {});
  }, [user, location.pathname]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current   && !notifRef.current.contains(e.target as Node))   setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  const getDashboardLink = () => {
    if (!user) return '/';
    if (user.role === 'admin')      return '/admin';
    if (user.role === 'instructor') return '/instructor';
    return '/student';
  };

  const handleMarkAllRead = async () => {
    await notificationsApi.markAllRead();
    setNotifications(n => n.map(x => ({ ...x, isRead: true })));
    setUnreadCount(0);
    setNotifOpen(false);
  };

  const handleNotifClick = async (n: any) => {
    if (!n.isRead) {
      await notificationsApi.markRead(n.id);
      setNotifications(ns => ns.map(x => x.id === n.id ? { ...x, isRead: true } : x));
      setUnreadCount(c => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const role = user?.role || 'public';
  const navLinks = NAV_LINKS[role as keyof typeof NAV_LINKS] || NAV_LINKS.public;

  // On mobile show max 4 links, rest in hamburger

  const isActive = (path: string) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  const notifTypeEmoji: Record<string, string> = {
    session: '📹', payment: '💳', course: '📚', discussion: '💬',
    assignment: '📝', system: '🔔',
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ──────────────────────────────────────────────────────── */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">EduLearn</span>
          </Link>

          {/* ── Desktop Nav Links ──────────────────────────────────────────── */}
          <div className="hidden md:flex items-center gap-0.5">
            {navLinks.map(link => (
              <Link
                key={link.to + link.label}
                to={link.to}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                  isActive(link.to)
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                )}
              >
                {link.icon}
                {link.label}
              </Link>
            ))}
          </div>

          {/* ── Right Side ────────────────────────────────────────────────── */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
                    className="relative p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <span className="font-semibold text-slate-900 text-sm">Notifications</span>
                        {unreadCount > 0 && (
                          <button onClick={handleMarkAllRead} className="text-xs text-indigo-600 hover:underline">
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-sm text-slate-400">No notifications yet</div>
                        ) : notifications.map(n => (
                          <div
                            key={n.id}
                            onClick={() => handleNotifClick(n)}
                            className={cn(
                              'px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors',
                              !n.isRead && 'bg-indigo-50/40'
                            )}
                          >
                            <div className="flex gap-3 items-start">
                              <span className="text-lg shrink-0">{notifTypeEmoji[n.type] || '🔔'}</span>
                              <div className="flex-1 min-w-0">
                                <p className={cn('text-sm text-slate-900', !n.isRead && 'font-semibold')}>{n.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5 truncate">{n.message}</p>
                              </div>
                              {!n.isRead && <span className="w-2 h-2 bg-indigo-500 rounded-full shrink-0 mt-2" />}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-slate-100 px-4 py-2">
                        <Link to="/notifications" onClick={() => setNotifOpen(false)}
                          className="block text-center text-xs text-indigo-600 hover:underline py-1">
                          View all notifications →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile dropdown */}
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-medium text-slate-900 leading-tight">{user.name.split(' ')[0]}</p>
                      <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                    </div>
                    <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-slate-100">
                        <p className="font-semibold text-slate-900 text-sm">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                        <span className="inline-block mt-1 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full capitalize">
                          {user.role}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link to={getDashboardLink()} onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                          <LayoutDashboard className="w-4 h-4 text-slate-400" /> Dashboard
                        </Link>
                        <Link to="/profile" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                          <User className="w-4 h-4 text-slate-400" /> My Profile
                        </Link>
                        <Link to="/notifications" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                          <Bell className="w-4 h-4 text-slate-400" />
                          Notifications
                          {unreadCount > 0 && (
                            <span className="ml-auto bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">{unreadCount}</span>
                          )}
                        </Link>
                        <Link to="/settings" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                          <Settings className="w-4 h-4 text-slate-400" /> Settings
                        </Link>

                        {/* Role-specific quick links */}
                        {user.role === 'student' && (
                          <>
                            <div className="mx-4 my-1 border-t border-slate-100" />
                            <Link to="/student/my-courses" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <GraduationCap className="w-4 h-4 text-slate-400" /> My Courses
                            </Link>
                            <Link to="/student/progress" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <TrendingUp className="w-4 h-4 text-slate-400" /> My Progress
                            </Link>
                            <Link to="/student/payments" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <CreditCard className="w-4 h-4 text-slate-400" /> Payment History
                            </Link>
                          </>
                        )}
                        {user.role === 'instructor' && (
                          <>
                            <div className="mx-4 my-1 border-t border-slate-100" />
                            <Link to="/instructor/courses" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <BookOpen className="w-4 h-4 text-slate-400" /> Manage Courses
                            </Link>
                            <Link to="/instructor/live-sessions" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <Video className="w-4 h-4 text-slate-400" /> Live Sessions
                            </Link>
                          </>
                        )}
                        {user.role === 'admin' && (
                          <>
                            <div className="mx-4 my-1 border-t border-slate-100" />
                            <Link to="/admin/users" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <Users className="w-4 h-4 text-slate-400" /> Manage Users
                            </Link>
                            <Link to="/admin/courses" onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                              <ShieldCheck className="w-4 h-4 text-slate-400" /> Manage Courses
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="border-t border-slate-100 py-1">
                        <button onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">
                  Sign In
                </Link>
                <Link to="/register"
                  className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Menu ───────────────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navLinks.map(link => (
            <Link
              key={link.to + link.label}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors',
                isActive(link.to) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
              )}
            >
              {link.icon} {link.label}
            </Link>
          ))}
          {user && (
            <>
              <div className="border-t border-slate-100 my-2" />
              <Link to="/notifications" onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-slate-50">
                <Bell className="w-4 h-4" /> Notifications
                {unreadCount > 0 && <span className="bg-red-500 text-white text-xs px-1.5 rounded-full">{unreadCount}</span>}
              </Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-slate-50">
                <User className="w-4 h-4" /> Profile
              </Link>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  );
};