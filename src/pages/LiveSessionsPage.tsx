// =============================================================================
// LIVE SESSIONS PAGE – Real API (public + authenticated)
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Video, Calendar, Clock, Users, ExternalLink, Loader2 } from 'lucide-react';
import { liveSessionsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { format, isFuture, isPast } from 'date-fns';
import { cn } from '../utils/cn';
import toast from 'react-hot-toast';

const statusColors: Record<string, string> = {
  scheduled: 'bg-indigo-100 text-indigo-700',
  live:      'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-500',
  cancelled: 'bg-red-100 text-red-600',
};

export const LiveSessionsPage: React.FC = () => {
  
  const [sessions, setSessions]   = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState<'upcoming' | 'all' | 'completed'>('upcoming');

  useEffect(() => {
    liveSessionsApi.getAll()
      .then(setSessions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleJoin = async (session: any) => {
    const link = session.meetingLink || session.meeting_link;
    if (!link) { toast.error('No meeting link available'); return; }
    window.open(link, '_blank');
  };

  const filtered = sessions.filter(s => {
    const dt = new Date(s.scheduledAt || s.scheduled_at);
    if (filter === 'upcoming')  return s.status === 'scheduled' && isFuture(dt);
    if (filter === 'completed') return s.status === 'completed' || isPast(dt);
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Live Classes</h1>
          <p className="text-slate-500">Join interactive live sessions with expert instructors</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {(['upcoming','all','completed'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={cn('px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize',
                filter === f ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}>
              {f === 'upcoming' ? 'Upcoming' : f === 'completed' ? 'Past Sessions' : 'All Sessions'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Video className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No sessions found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(s => {
              const dt = new Date(s.scheduledAt || s.scheduled_at);
              const isUpcoming = isFuture(dt) && s.status === 'scheduled';
              const link = s.meetingLink || s.meeting_link;
              return (
                <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-700 rounded-xl flex items-center justify-center">
                      <Video className="w-5 h-5 text-white" />
                    </div>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', statusColors[s.status] || statusColors.scheduled)}>
                      {s.status}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">{s.title}</h3>
                  <p className="text-xs text-indigo-600 mb-1">{s.courseTitle || s.course_title}</p>
                  <p className="text-xs text-slate-500 mb-3 line-clamp-2">{s.description}</p>
                  <div className="flex flex-col gap-1.5 text-xs text-slate-500 mb-4">
                    <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{format(dt, 'EEE, MMM d, yyyy')}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{format(dt, 'h:mm a')} • {s.duration} mins</span>
                    <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />by {s.instructorName || s.instructor_name}</span>
                  </div>
                  {isUpcoming && link && (
                    <button onClick={() => handleJoin(s)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
                      <ExternalLink className="w-4 h-4" /> Join Session
                    </button>
                  )}
                  {!isUpcoming && link && (
                    <p className="text-xs text-center text-slate-400">Session {s.status}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
