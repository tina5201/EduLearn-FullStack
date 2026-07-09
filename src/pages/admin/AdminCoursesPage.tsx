// =============================================================================
// ADMIN COURSES PAGE – Full course oversight with real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Trash2, Loader2, Eye, EyeOff } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { coursesApi } from '../../lib/api';
import { Badge } from '../../components/ui/Card';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

const levelColors: Record<string, 'success' | 'warning' | 'error'> = {
  Beginner: 'success', Intermediate: 'warning', Advanced: 'error',
};

export const AdminCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');

  const load = () => {
    coursesApi.getAll()
      .then(setCourses)
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const togglePublish = async (course: any) => {
    try {
      const updated = await coursesApi.update(course.id, { isPublished: !(course.isPublished ?? course.is_published) });
      setCourses(cs => cs.map(c => c.id === course.id ? updated : c));
      toast.success(updated.isPublished ? 'Course published' : 'Course unpublished');
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this course permanently? All enrollments and lessons will be removed.')) return;
    try {
      await coursesApi.delete(id);
      setCourses(cs => cs.filter(c => c.id !== id));
      toast.success('Course deleted');
    } catch (e: any) { toast.error(e.message); }
  };

  const filtered = courses.filter(c =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) ||
    (c.instructorName || c.instructor_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Course Management</h1>
          <p className="text-slate-500 text-sm mt-1">{courses.length} total courses</p>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search courses or instructors..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No courses found</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-50">
            {filtered.map(c => {
              const published = c.isPublished ?? c.is_published;
              return (
                <div key={c.id} className="flex items-center gap-4 p-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-slate-900 text-sm truncate">{c.title}</p>
                      <Badge variant={levelColors[c.level] || 'default'}>{c.level}</Badge>
                      {!published && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Unpublished</span>}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      by {c.instructorName || c.instructor_name} • {c.category} • {c.enrollmentCount || 0} students • {c.price === 0 ? 'Free' : `$${c.price}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => togglePublish(c)}
                      className={cn('p-1.5 rounded-lg transition-colors',
                        published ? 'text-emerald-500 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-50'
                      )} title={published ? 'Unpublish' : 'Publish'}>
                      {published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button onClick={() => handleDelete(c.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
