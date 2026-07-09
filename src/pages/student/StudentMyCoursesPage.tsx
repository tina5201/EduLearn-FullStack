// =============================================================================
// STUDENT MY COURSES PAGE – Real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle, Play, Loader2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Badge } from '../../components/ui/Card';
import { enrollmentsApi, progressApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../utils/cn';

export const StudentMyCoursesPage: React.FC = () => {
  const { user } = useAuthStore();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [loading, setLoading]         = useState(true);
  const [filter, setFilter]           = useState<'all' | 'in-progress' | 'completed'>('all');

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [enrs, prog] = await Promise.all([
          enrollmentsApi.getMyEnrollments(),
          progressApi.getAll(),
        ]);
        setEnrollments(enrs);
        const map: Record<string, number> = {};
        prog.forEach((p: any) => { map[p.courseId] = p.percent; });
        setProgressMap(map);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  const filtered = enrollments.filter(e => {
    const pct = progressMap[e.courseId] || 0;
    if (filter === 'completed')  return pct === 100;
    if (filter === 'in-progress') return pct > 0 && pct < 100;
    return true;
  });

  const levelColors: Record<string, 'success' | 'warning' | 'error'> = {
    Beginner: 'success', Intermediate: 'warning', Advanced: 'error',
  };

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Courses</h1>
          <p className="text-slate-500 text-sm mt-1">{enrollments.length} courses enrolled</p>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {(['all','in-progress','completed'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={cn('px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize',
                filter === f ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}>
              {f === 'all' ? 'All Courses' : f === 'in-progress' ? 'In Progress' : 'Completed'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No courses found</p>
            <Link to="/courses" className="text-indigo-600 text-sm hover:underline mt-2 inline-block">Browse catalog →</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(enr => {
              const c = enr.course || {};
              const pct = progressMap[enr.courseId] || 0;
              const done = pct === 100;
              return (
                <div key={enr.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                  <div className="h-28 bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center relative">
                    <BookOpen className="w-8 h-8 text-white/70" />
                    {done && (
                      <div className="absolute top-2 right-2 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Completed
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <Badge variant={levelColors[c.level] || 'default'}>{c.level}</Badge>
                    <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 mb-1">{c.title}</h3>
                    <p className="text-xs text-slate-400 mb-3">by {c.instructorName || c.instructor_name}</p>
                    {/* Progress */}
                    <div className="mb-3">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Progress</span><span>{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/courses/${enr.courseId}/learn`}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition-colors">
                        <Play className="w-3 h-3" />{pct > 0 ? 'Continue' : 'Start'}
                      </Link>
                      <Link to={`/courses/${enr.courseId}/discuss`}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium rounded-lg hover:bg-slate-100 transition-colors">
                        Discuss
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
