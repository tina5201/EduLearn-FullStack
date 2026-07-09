// =============================================================================
// INSTRUCTOR COURSES PAGE – Full CRUD with real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Edit2, Trash2, ChevronDown, ChevronUp, Loader2, X } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { coursesApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
// import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

const LEVELS   = ['Beginner', 'Intermediate', 'Advanced'];
const CATS     = ['Web Development','Data Science','Cloud Computing','Design','Mobile Development','DevOps','Cybersecurity','Business'];

interface CourseForm { title:string; description:string; category:string; level:string; price:string; duration:string; tags:string; }
const EMPTY_FORM: CourseForm = { title:'', description:'', category:'Web Development', level:'Beginner', price:'0', duration:'', tags:'' };

interface LessonForm { title:string; content:string; duration:string; videoUrl:string; }
const EMPTY_LESSON: LessonForm = { title:'', content:'', duration:'', videoUrl:'' };

export const InstructorCoursesPage: React.FC = () => {
  const { user } = useAuthStore();
  const [courses, setCourses]       = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editingCourse, setEditingCourse] = useState<any | null>(null);
  const [form, setForm]             = useState<CourseForm>(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);
  // Lesson management
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [lessonsMap, setLessonsMap] = useState<Record<string, any[]>>({});
  const [lessonForm, setLessonForm] = useState<LessonForm>(EMPTY_LESSON);
  const [addingLesson, setAddingLesson]   = useState<string | null>(null);
  const [savingLesson, setSavingLesson]   = useState(false);

  const load = async () => {
    try {
      const all = await coursesApi.getAll();
      setCourses(all.filter((c: any) => c.instructorId === user?.id || c.instructor_id === user?.id));
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const openNew = () => { setForm(EMPTY_FORM); setEditingCourse(null); setShowForm(true); };
  const openEdit = (c: any) => {
    setForm({ title: c.title, description: c.description||'', category: c.category, level: c.level, price: String(c.price), duration: c.duration||'', tags: (c.tags||[]).join(', ') });
    setEditingCourse(c); setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = { ...form, price: parseFloat(form.price)||0, tags: form.tags.split(',').map(t=>t.trim()).filter(Boolean) };
      if (editingCourse) {
        const updated = await coursesApi.update(editingCourse.id, data);
        setCourses(cs => cs.map(c => c.id === editingCourse.id ? updated : c));
        toast.success('Course updated!');
      } else {
        const created = await coursesApi.create(data);
        setCourses(cs => [created, ...cs]);
        toast.success('Course created!');
      }
      setShowForm(false); setEditingCourse(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this course? This cannot be undone.')) return;
    try {
      await coursesApi.delete(id);
      setCourses(cs => cs.filter(c => c.id !== id));
      toast.success('Course deleted');
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleLessons = async (courseId: string) => {
    if (expandedCourseId === courseId) { setExpandedCourseId(null); return; }
    setExpandedCourseId(courseId);
    if (lessonsMap[courseId]) return;
    try {
      const ls = await coursesApi.getLessons(courseId);
      setLessonsMap(m => ({ ...m, [courseId]: ls }));
    } catch (e: any) { toast.error(e.message); }
  };

  const handleAddLesson = async (courseId: string, e: React.FormEvent) => {
    e.preventDefault();
    setSavingLesson(true);
    try {
      const lesson = await coursesApi.addLesson(courseId, { ...lessonForm });
      setLessonsMap(m => ({ ...m, [courseId]: [...(m[courseId]||[]), lesson] }));
      setCourses(cs => cs.map(c => c.id === courseId ? { ...c, totalLessons: (c.totalLessons||0)+1, total_lessons: (c.total_lessons||0)+1 } : c));
      setLessonForm(EMPTY_LESSON); setAddingLesson(null);
      toast.success('Lesson added!');
    } catch (e: any) { toast.error(e.message); }
    finally { setSavingLesson(false); }
  };

  const handleDeleteLesson = async (courseId: string, lessonId: string) => {
    try {
      await coursesApi.deleteLesson(courseId, lessonId);
      setLessonsMap(m => ({ ...m, [courseId]: m[courseId].filter(l => l.id !== lessonId) }));
      setCourses(cs => cs.map(c => c.id === courseId ? { ...c, totalLessons: Math.max(0,(c.totalLessons||1)-1), total_lessons: Math.max(0,(c.total_lessons||1)-1) } : c));
      toast.success('Lesson deleted');
    } catch (e: any) { toast.error(e.message); }
  };

  const InputCls = "w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500";

  return (
    <DashboardLayout role="instructor">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Courses</h1>
            <p className="text-slate-500 text-sm mt-1">{courses.length} courses</p>
          </div>
          <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" /> New Course
          </button>
        </div>

        {/* Course Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">{editingCourse ? 'Edit Course' : 'Create Course'}</h2>
                <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleSave} className="p-5 space-y-3">
                <input className={InputCls} placeholder="Course title *" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} required />
                <textarea className={InputCls} placeholder="Description *" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={3} required />
                <div className="grid grid-cols-2 gap-3">
                  <select className={InputCls} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                    {CATS.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <select className={InputCls} value={form.level} onChange={e=>setForm(f=>({...f,level:e.target.value}))}>
                    {LEVELS.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input className={InputCls} type="number" step="0.01" min="0" placeholder="Price (0 = Free)" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))} />
                  <input className={InputCls} placeholder="Duration (e.g. 20h 30m)" value={form.duration} onChange={e=>setForm(f=>({...f,duration:e.target.value}))} />
                </div>
                <input className={InputCls} placeholder="Tags (comma separated)" value={form.tags} onChange={e=>setForm(f=>({...f,tags:e.target.value}))} />
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-60">
                    {saving ? 'Saving...' : editingCourse ? 'Save Changes' : 'Create Course'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Courses List */}
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : courses.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No courses yet. Create your first course!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map(course => (
              <div key={course.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                {/* Course row */}
                <div className="flex items-center gap-4 p-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 truncate">{course.title}</p>
                    <p className="text-xs text-slate-400">{course.category} • {course.level} • {course.totalLessons || course.total_lessons || 0} lessons • {course.price === 0 ? 'Free' : `$${course.price}`}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => toggleLessons(course.id)}
                      className="flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600 transition-colors px-2 py-1.5 rounded-lg hover:bg-slate-50">
                      Lessons {expandedCourseId === course.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                    <button onClick={() => openEdit(course)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(course.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Lessons panel */}
                {expandedCourseId === course.id && (
                  <div className="border-t border-slate-100 p-4 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-slate-700">Lessons</h4>
                      {addingLesson !== course.id && (
                        <button onClick={() => { setAddingLesson(course.id); setLessonForm(EMPTY_LESSON); }}
                          className="flex items-center gap-1 text-xs text-indigo-600 hover:underline">
                          <Plus className="w-3 h-3" /> Add Lesson
                        </button>
                      )}
                    </div>

                    {/* Lesson list */}
                    {(lessonsMap[course.id] || []).map((lesson, idx) => (
                      <div key={lesson.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                        <span className="text-xs text-slate-400 w-5 text-center">{idx + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm text-slate-800">{lesson.title}</p>
                          <p className="text-xs text-slate-400">{lesson.duration}</p>
                        </div>
                        <button onClick={() => handleDeleteLesson(course.id, lesson.id)}
                          className="p-1 text-slate-300 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {/* Add lesson form */}
                    {addingLesson === course.id && (
                      <form onSubmit={e => handleAddLesson(course.id, e)} className="mt-3 space-y-2 bg-white border border-slate-200 rounded-xl p-3">
                        <input className={InputCls} placeholder="Lesson title *" value={lessonForm.title} onChange={e=>setLessonForm(f=>({...f,title:e.target.value}))} required />
                        <textarea className={InputCls} placeholder="Lesson content *" value={lessonForm.content} onChange={e=>setLessonForm(f=>({...f,content:e.target.value}))} rows={2} required />
                        <div className="grid grid-cols-2 gap-2">
                          <input className={InputCls} placeholder="Duration (e.g. 45m)" value={lessonForm.duration} onChange={e=>setLessonForm(f=>({...f,duration:e.target.value}))} />
                          <input className={InputCls} placeholder="Video URL (optional)" value={lessonForm.videoUrl} onChange={e=>setLessonForm(f=>({...f,videoUrl:e.target.value}))} />
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" disabled={savingLesson} className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg disabled:opacity-60">
                            {savingLesson ? 'Adding...' : 'Add Lesson'}
                          </button>
                          <button type="button" onClick={() => setAddingLesson(null)} className="px-3 py-1.5 text-slate-600 text-xs border border-slate-200 rounded-lg">Cancel</button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
