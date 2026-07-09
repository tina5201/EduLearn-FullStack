// =============================================================================
// STUDENT PROGRESS PAGE – Real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, BookOpen, CheckCircle, Loader2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { enrollmentsApi, progressApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../utils/cn';

export const StudentProgressPage: React.FC = () => {
  const { user } = useAuthStore();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, any>>({});
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [enrs, prog] = await Promise.all([
          enrollmentsApi.getMyEnrollments(),
          progressApi.getAll(),
        ]);
        setEnrollments(enrs);
        const map: Record<string, any> = {};
        prog.forEach((p: any) => { map[p.courseId] = p; });
        setProgressMap(map);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  const overallProgress = enrollments.length === 0 ? 0
    : Math.round(enrollments.reduce((sum, e) => sum + (progressMap[e.courseId]?.percent || 0), 0) / enrollments.length);

  const _totalLessons = enrollments.reduce((s, e) => s + (e.course?.totalLessons || 0), 0);
  const completedLessons = Object.values(progressMap).reduce((s: number, p: any) => s + (p.completedCount || 0), 0);

  return (
    <DashboardLayout role="student">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Learning Progress</h1>
          <p className="text-slate-500 text-sm mt-1">Track your journey across all courses</p>
        </div>

        {/* Overall stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
            <div className="text-3xl font-bold text-indigo-600">{overallProgress}%</div>
            <div className="text-sm text-slate-500 mt-1">Overall Progress</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
            <div className="text-3xl font-bold text-emerald-600">{completedLessons}</div>
            <div className="text-sm text-slate-500 mt-1">Lessons Completed</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
            <div className="text-3xl font-bold text-violet-600">{enrollments.length}</div>
            <div className="text-sm text-slate-500 mt-1">Courses Enrolled</div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : enrollments.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No courses enrolled yet.</p>
            <Link to="/courses" className="text-indigo-600 text-sm hover:underline mt-2 inline-block">Start learning →</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {enrollments.map(enr => {
              const c = enr.course || {};
              const p = progressMap[enr.courseId];
              const pct = p?.percent || 0;
              const completed = p?.completedCount || 0;
              const total = c.totalLessons || 0;
              return (
                <div key={enr.id} className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">{c.title}</h3>
                      <p className="text-xs text-slate-400">{c.category} • {c.level}</p>
                    </div>
                    {pct === 100 && (
                      <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-1 rounded-full">
                        <CheckCircle className="w-3 h-3" /> Done
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">{completed} / {total} lessons</span>
                      <span className="font-semibold text-indigo-600">{pct}%</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={cn('h-full rounded-full transition-all',
                        pct === 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                      )} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link to={`/courses/${enr.courseId}/learn`}
                      className="text-xs text-indigo-600 hover:underline font-medium">
                      {pct < 100 ? 'Continue Learning →' : 'Review Course →'}
                    </Link>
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
