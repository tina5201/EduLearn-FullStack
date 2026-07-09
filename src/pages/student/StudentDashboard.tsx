// =============================================================================
// STUDENT DASHBOARD – Real API data
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle, Video, TrendingUp, ArrowRight, Play, Loader2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard, Card } from '../../components/ui/Card';
import { enrollmentsApi, progressApi, liveSessionsApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { format, isFuture } from 'date-fns';
// import { cn } from '../../utils/cn';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [sessions, setSessions]       = useState<any[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [enrs, prog, sess] = await Promise.all([
          enrollmentsApi.getMyEnrollments(),
          progressApi.getAll(),
          liveSessionsApi.getUpcoming(),
        ]);
        setEnrollments(enrs);
        const map: Record<string, number> = {};
        prog.forEach((p: any) => { map[p.courseId] = p.percent; });
        setProgressMap(map);
        setSessions(sess.filter((s: any) => isFuture(new Date(s.scheduledAt || s.scheduled_at))).slice(0, 3));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (!user) return null;
  if (loading) return (
    <DashboardLayout role="student">
      <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
    </DashboardLayout>
  );

  const completedCount = enrollments.filter(e => (progressMap[e.courseId] || 0) === 100).length;
  const totalLessonsCompleted = enrollments.reduce((sum, e) => {
    const course = e.course || {};
    const pct = progressMap[e.courseId] || 0;
    return sum + Math.round((pct / 100) * (course.totalLessons || 0));
  }, 0);

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user.name.split(' ')[0]}! 👋</h1>
          <p className="text-slate-500 text-sm mt-1">Continue where you left off</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Enrolled Courses" value={enrollments.length} icon={<BookOpen className="w-5 h-5" />} color="indigo" />
          <StatCard title="Completed" value={completedCount} icon={<CheckCircle className="w-5 h-5" />} color="emerald" />
          <StatCard title="Lessons Done" value={totalLessonsCompleted} icon={<Play className="w-5 h-5" />} color="violet" />
          <StatCard title="Upcoming Sessions" value={sessions.length} icon={<Video className="w-5 h-5" />} color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* My Courses */}
          <div className="lg:col-span-2">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">My Courses</h2>
                <Link to="/student/my-courses" className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {enrollments.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No courses yet. <Link to="/courses" className="text-indigo-600 hover:underline">Browse courses</Link></p>
                </div>
              ) : (
                <div className="space-y-3">
                  {enrollments.slice(0, 4).map(enr => {
                    const course = enr.course || {};
                    const pct = progressMap[enr.courseId] || 0;
                    return (
                      <Link key={enr.id} to={`/courses/${enr.courseId}/learn`}
                        className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 text-sm truncate group-hover:text-indigo-600">{course.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-slate-400 flex-shrink-0">{pct}%</span>
                          </div>
                        </div>
                        <TrendingUp className="w-4 h-4 text-slate-300 group-hover:text-indigo-400" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Upcoming Sessions */}
          <div>
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">Upcoming Sessions</h2>
                <Link to="/live-sessions" className="text-xs text-indigo-600 hover:underline">View all</Link>
              </div>
              {sessions.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">No upcoming sessions</p>
              ) : (
                <div className="space-y-3">
                  {sessions.map(s => (
                    <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="font-medium text-slate-900 text-sm">{s.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.courseTitle || s.course_title}</p>
                      <p className="text-xs text-indigo-600 mt-1 font-medium">
                        {format(new Date(s.scheduledAt || s.scheduled_at), 'MMM d, h:mm a')}
                      </p>
                      {(s.meetingLink || s.meeting_link) && (
                        <a href={s.meetingLink || s.meeting_link} target="_blank" rel="noopener noreferrer"
                          className="mt-2 flex items-center gap-1 text-xs text-emerald-600 hover:underline">
                          <Video className="w-3 h-3" /> Join Session
                        </a>
                      )}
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
