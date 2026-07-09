// =============================================================================
// INSTRUCTOR DASHBOARD – Real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, DollarSign, Video, Loader2, Plus, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard, Card } from '../../components/ui/Card';
import { adminApi, coursesApi, liveSessionsApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';

export const InstructorDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats]     = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c, sess] = await Promise.all([
          adminApi.getInstructorStats(),
          coursesApi.getAll(),
          liveSessionsApi.getAll(),
        ]);
        setStats(s);
        // Filter instructor's own courses
        setCourses(c.filter((x: any) => x.instructorId === user?.id || x.instructor_id === user?.id));
        setSessions(sess.filter((x: any) => x.instructorId === user?.id || x.instructor_id === user?.id).slice(0, 3));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  if (loading) return (
    <DashboardLayout role="instructor">
      <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout role="instructor">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Instructor Dashboard</h1>
            <p className="text-slate-500 text-sm mt-1">Welcome back, {user?.name}</p>
          </div>
          <Link to="/instructor/courses" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" /> New Course
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="My Courses"    value={stats?.totalCourses   || 0} icon={<BookOpen className="w-5 h-5" />} color="indigo" />
          <StatCard title="Total Students" value={stats?.totalStudents  || 0} icon={<Users className="w-5 h-5" />} color="emerald" />
          <StatCard title="Revenue (USD)" value={`$${(stats?.totalRevenue || 0).toFixed(0)}`} icon={<DollarSign className="w-5 h-5" />} color="amber" />
          <StatCard title="Live Sessions" value={stats?.totalLiveSessions || 0} icon={<Video className="w-5 h-5" />} color="violet" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* My Courses */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">My Courses</h2>
                <Link to="/instructor/courses" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                  Manage <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {courses.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No courses yet.</p>
                  <Link to="/instructor/courses" className="text-indigo-600 text-sm hover:underline">Create your first course →</Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {courses.slice(0, 5).map(c => (
                    <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                      <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{c.title}</p>
                        <p className="text-xs text-slate-400">{c.enrollmentCount || 0} students • {c.level}</p>
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{c.price === 0 ? 'Free' : `$${c.price}`}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Upcoming Sessions */}
          <div>
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">Live Sessions</h2>
                <Link to="/instructor/live-sessions" className="text-xs text-indigo-600 hover:underline">Manage</Link>
              </div>
              {sessions.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-sm">
                  <Video className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>No sessions scheduled.</p>
                  <Link to="/instructor/live-sessions" className="text-indigo-600 hover:underline text-xs mt-1 block">Schedule one →</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {sessions.map(s => (
                    <div key={s.id} className="p-3 bg-slate-50 rounded-xl">
                      <p className="text-sm font-medium text-slate-900">{s.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.courseTitle || s.course_title}</p>
                      <span className="text-xs text-indigo-600 font-medium">{s.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
