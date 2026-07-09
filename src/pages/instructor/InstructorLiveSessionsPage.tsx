// =============================================================================
// INSTRUCTOR LIVE SESSIONS PAGE – Real API CRUD
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Video, Plus, Edit2, Trash2, Loader2, X, ExternalLink } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { liveSessionsApi, coursesApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

interface SessionForm { courseId:string; title:string; description:string; scheduledAt:string; duration:string; meetingLink:string; }
const EMPTY: SessionForm = { courseId:'', title:'', description:'', scheduledAt:'', duration:'60', meetingLink:'' };

const statusColors: Record<string, string> = {
  scheduled: 'bg-indigo-100 text-indigo-700',
  live:      'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-500',
  cancelled: 'bg-red-100 text-red-500',
};

export const InstructorLiveSessionsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [sessions, setSessions]   = useState<any[]>([]);
  const [courses, setCourses]     = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [editingSession, setEditingSession] = useState<any>(null);
  const [form, setForm]           = useState<SessionForm>(EMPTY);
  const [saving, setSaving]       = useState(false);

  const load = async () => {
    try {
      const [sess, crs] = await Promise.all([
        liveSessionsApi.getAll(),
        coursesApi.getAll(),
      ]);
      setSessions(sess.filter((s: any) => s.instructorId === user?.id || s.instructor_id === user?.id));
      setCourses(crs.filter((c: any) => c.instructorId === user?.id || c.instructor_id === user?.id));
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const openNew = () => {
    setForm({ ...EMPTY, courseId: courses[0]?.id || '' });
    setEditingSession(null); setShowForm(true);
  };
  const openEdit = (s: any) => {
    const dt = s.scheduledAt || s.scheduled_at;
    setForm({
      courseId: s.courseId || s.course_id,
      title: s.title, description: s.description || '',
      scheduledAt: dt ? new Date(dt).toISOString().slice(0,16) : '',
      duration: String(s.duration), meetingLink: s.meetingLink || s.meeting_link || '',
    });
    setEditingSession(s); setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.courseId) { toast.error('Select a course'); return; }
    setSaving(true);
    try {
      const data = { ...form, duration: parseInt(form.duration)||60 };
      if (editingSession) {
        const updated = await liveSessionsApi.update(editingSession.id, data);
        setSessions(ss => ss.map(s => s.id === editingSession.id ? updated : s));
        toast.success('Session updated!');
      } else {
        const created = await liveSessionsApi.create(data);
        setSessions(ss => [...ss, created]);
        toast.success('Session scheduled!');
      }
      setShowForm(false); setEditingSession(null);
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session?')) return;
    try {
      await liveSessionsApi.delete(id);
      setSessions(ss => ss.filter(s => s.id !== id));
      toast.success('Session deleted');
    } catch (e: any) { toast.error(e.message); }
  };

  const InputCls = "w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500";

  return (
    <DashboardLayout role="instructor">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Live Sessions</h1>
            <p className="text-slate-500 text-sm mt-1">{sessions.length} sessions</p>
          </div>
          <button onClick={openNew} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700">
            <Plus className="w-4 h-4" /> Schedule Session
          </button>
        </div>

        {/* Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl">
              <div className="flex items-center justify-between p-5 border-b border-slate-100">
                <h2 className="font-bold text-slate-900">{editingSession ? 'Edit Session' : 'Schedule Session'}</h2>
                <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleSave} className="p-5 space-y-3">
                <select className={InputCls} value={form.courseId} onChange={e=>setForm(f=>({...f,courseId:e.target.value}))} required>
                  <option value="">Select course *</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
                <input className={InputCls} placeholder="Session title *" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} required />
                <textarea className={InputCls} placeholder="Description" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Date & Time *</label>
                    <input type="datetime-local" className={InputCls} value={form.scheduledAt} onChange={e=>setForm(f=>({...f,scheduledAt:e.target.value}))} required />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Duration (minutes)</label>
                    <input type="number" className={InputCls} min="15" placeholder="60" value={form.duration} onChange={e=>setForm(f=>({...f,duration:e.target.value}))} />
                  </div>
                </div>
                <input className={InputCls} placeholder="Meeting link (Zoom / Google Meet)" value={form.meetingLink} onChange={e=>setForm(f=>({...f,meetingLink:e.target.value}))} />
                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-60">
                    {saving ? 'Saving...' : editingSession ? 'Save Changes' : 'Schedule Session'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2.5 border border-slate-200 text-slate-600 text-sm rounded-xl">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Video className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No sessions scheduled yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map(s => {
              const dt = new Date(s.scheduledAt || s.scheduled_at);
              const link = s.meetingLink || s.meeting_link;
              return (
                <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-700 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Video className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <p className="font-medium text-slate-900 text-sm">{s.title}</p>
                      <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', statusColors[s.status])}>{s.status}</span>
                    </div>
                    <p className="text-xs text-slate-500">{s.courseTitle || s.course_title} • {format(dt, 'MMM d, yyyy h:mm a')} • {s.duration} min</p>
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline flex items-center gap-1 mt-0.5">
                        <ExternalLink className="w-3 h-3" /> {link.slice(0,50)}{link.length > 50 ? '...' : ''}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => openEdit(s)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(s.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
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
