// =============================================================================
// ADMIN DASHBOARD – Real API stats
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, DollarSign, TrendingUp, Video, Award, Loader2, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard, Card } from '../../components/ui/Card';
import { adminApi } from '../../lib/api';
import { format } from 'date-fns';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats]   = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <DashboardLayout role="admin">
      <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Platform overview and analytics</p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard title="Total Users"       value={stats?.totalUsers       || 0} icon={<Users className="w-5 h-5" />}       color="indigo" />
          <StatCard title="Courses"           value={stats?.totalCourses     || 0} icon={<BookOpen className="w-5 h-5" />}    color="violet" />
          <StatCard title="Enrollments"       value={stats?.totalEnrollments || 0} icon={<TrendingUp className="w-5 h-5" />} color="emerald" />
          <StatCard title="Revenue (USD)"     value={`$${(stats?.totalRevenue||0).toFixed(0)}`} icon={<DollarSign className="w-5 h-5" />} color="amber" />
          <StatCard title="Active Students"   value={stats?.activeStudents   || 0} icon={<Award className="w-5 h-5" />}      color="sky" />
          <StatCard title="Live Sessions"     value={stats?.liveSessions     || 0} icon={<Video className="w-5 h-5" />}      color="rose" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Enrollments */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Recent Enrollments</h2>
              <Link to="/admin/users" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {(stats?.recentEnrollments || []).map((e: any, idx: number) => (
                <div key={idx} className="py-2.5 flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {e.user_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{e.user_name}</p>
                    <p className="text-xs text-slate-400 truncate">{e.course_title}</p>
                  </div>
                  <span className="text-xs text-slate-400 flex-shrink-0">
                    {format(new Date(e.enrolled_at), 'MMM d')}
                  </span>
                </div>
              ))}
              {(!stats?.recentEnrollments?.length) && (
                <p className="text-sm text-slate-400 py-4 text-center">No recent enrollments</p>
              )}
            </div>
          </Card>

          {/* Top Courses */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Top Courses</h2>
              <Link to="/admin/courses" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                Manage <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {(stats?.topCourses || []).map((c: any) => (
                <div key={c.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                    <p className="text-xs text-slate-400">{c.enrollments} enrollments</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 flex-shrink-0">
                    {c.price === 0 ? 'Free' : `$${c.price}`}
                  </span>
                </div>
              ))}
              {(!stats?.topCourses?.length) && (
                <p className="text-sm text-slate-400 text-center py-4">No courses yet</p>
              )}
            </div>
          </Card>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/admin/users',   label: 'Manage Users',   icon: <Users className="w-5 h-5" />,    color: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' },
            { to: '/admin/courses', label: 'Manage Courses', icon: <BookOpen className="w-5 h-5" />, color: 'bg-violet-50 text-violet-700 hover:bg-violet-100' },
            { to: '/courses',       label: 'Browse Catalog', icon: <TrendingUp className="w-5 h-5"/>,color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
            { to: '/live-sessions', label: 'Live Sessions',  icon: <Video className="w-5 h-5" />,    color: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
          ].map(item => (
            <Link key={item.to} to={item.to} className={`flex items-center gap-3 p-4 rounded-2xl font-medium text-sm transition-colors ${item.color}`}>
              {item.icon} {item.label}
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};
