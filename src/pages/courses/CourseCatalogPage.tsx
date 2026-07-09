// =============================================================================
// COURSE CATALOG PAGE – Fetches from real SQLite API
// =============================================================================
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, Clock, Users, Loader2 } from 'lucide-react';
import { coursesApi } from '../../lib/api';
import { Input, Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Card';
import { cn } from '../../utils/cn';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const PRICES = ['All', 'Free', 'Paid'];

export const CourseCatalogPage: React.FC = () => {
  const [courses, setCourses]       = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [search, setSearch]         = useState('');
  const [category, setCategory]     = useState('All');
  const [level, setLevel]           = useState('All');
  const [price, setPrice]           = useState('All');
  const [sort, setSort]             = useState('newest');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [c, cats] = await Promise.all([
          coursesApi.getAll(),
          coursesApi.getCategories(),
        ]);
        setCourses(c);
        setCategories(cats);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    let list = [...courses];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        (c.tags || []).some((t: string) => t.toLowerCase().includes(q)) ||
        (c.instructorName || '').toLowerCase().includes(q)
      );
    }
    if (category !== 'All') list = list.filter(c => c.category === category);
    if (level !== 'All')    list = list.filter(c => c.level === level);
    if (price === 'Free')   list = list.filter(c => c.price === 0);
    if (price === 'Paid')   list = list.filter(c => c.price > 0);
    if (sort === 'newest')    list.sort((a, b) => new Date(b.created_at||b.createdAt).getTime() - new Date(a.created_at||a.createdAt).getTime());
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc')list.sort((a, b) => b.price - a.price);
    if (sort === 'title')     list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [courses, search, category, level, price, sort]);

  const levelColors: Record<string, 'success' | 'warning' | 'error'> = {
    Beginner: 'success', Intermediate: 'warning', Advanced: 'error',
  };
  const gradients = [
    'from-indigo-500 to-violet-600','from-sky-500 to-indigo-600',
    'from-violet-500 to-purple-700','from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600', 'from-rose-500 to-pink-600',
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Course Catalog</h1>
          <p className="text-slate-500">
            {loading ? 'Loading courses...' : `Explore ${courses.length} courses and start learning today`}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-48">
            <Input placeholder="Search courses, topics, instructors..." value={search}
              onChange={e => setSearch(e.target.value)} leftIcon={<Search className="w-4 h-4" />} />
          </div>
          <Select value={category} onChange={e => setCategory(e.target.value)}
            options={['All', ...categories].map(c => ({ value: c, label: c }))} />
          <Select value={level} onChange={e => setLevel(e.target.value)}
            options={LEVELS.map(l => ({ value: l, label: l }))} />
          <Select value={price} onChange={e => setPrice(e.target.value)}
            options={PRICES.map(p => ({ value: p, label: p }))} />
          <Select value={sort} onChange={e => setSort(e.target.value)} options={[
            { value: 'newest',     label: 'Newest' },
            { value: 'price-asc',  label: 'Price: Low to High' },
            { value: 'price-desc', label: 'Price: High to Low' },
            { value: 'title',      label: 'A–Z' },
          ]} />
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700">
            <p className="font-medium">Failed to load courses</p>
            <p className="text-sm mt-1">{error}</p>
            <p className="text-sm mt-1">Make sure the backend server is running on port 5000.</p>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && (
          <>
            <p className="text-sm text-slate-500 mb-4">{filtered.length} course{filtered.length !== 1 ? 's' : ''} found</p>
            {filtered.length === 0 ? (
              <div className="text-center py-24 text-slate-400">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-medium text-slate-600">No courses found</p>
                <p className="text-sm mt-1">Try adjusting your filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((course, idx) => (
                  <Link key={course.id} to={`/courses/${course.id}`}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                    <div className={cn('h-36 bg-gradient-to-br flex items-center justify-center', gradients[idx % gradients.length])}>
                      <BookOpen className="w-10 h-10 text-white/80" />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={levelColors[course.level] || 'default'}>{course.level}</Badge>
                        <span className="text-xs text-slate-400">{course.category}</span>
                      </div>
                      <h3 className="font-semibold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors line-clamp-2">{course.title}</h3>
                      <p className="text-xs text-slate-500 mb-3">by {course.instructorName || course.instructor_name}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mb-4">
                        <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{course.totalLessons || course.total_lessons} lessons</span>
                        {course.duration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration}</span>}
                        {course.enrollmentCount !== undefined && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{course.enrollmentCount}</span>}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {course.price === 0 ? <span className="text-emerald-600">Free</span> : `$${course.price}`}
                        </span>
                        <span className="text-xs text-indigo-600 font-medium group-hover:underline">View Course →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
