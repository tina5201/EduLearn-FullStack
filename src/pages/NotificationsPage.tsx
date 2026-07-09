// =============================================================================
// NOTIFICATIONS PAGE – Real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, Loader2, Info, CreditCard, Video, BookOpen, MessageSquare } from 'lucide-react';
import { notificationsApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { cn } from '../utils/cn';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const typeIcons: Record<string, React.ReactNode> = {
  course:     <BookOpen className="w-4 h-4 text-indigo-500" />,
  payment:    <CreditCard className="w-4 h-4 text-emerald-500" />,
  session:    <Video className="w-4 h-4 text-violet-500" />,
  discussion: <MessageSquare className="w-4 h-4 text-amber-500" />,
  system:     <Info className="w-4 h-4 text-slate-400" />,
  assignment: <BookOpen className="w-4 h-4 text-orange-500" />,
};

export const NotificationsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [loading, setLoading]             = useState(true);

  const load = async () => {
    try {
      const data = await notificationsApi.getAll();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user) load(); }, [user]);

  const markAllRead = async () => {
    await notificationsApi.markAllRead();
    setNotifications(n => n.map(x => ({ ...x, isRead: true, is_read: 1 })));
    setUnreadCount(0);
    toast.success('All notifications marked as read');
  };

  const markRead = async (id: string) => {
    await notificationsApi.markRead(id);
    setNotifications(n => n.map(x => x.id === id ? { ...x, isRead: true, is_read: 1 } : x));
    setUnreadCount(c => Math.max(0, c - 1));
  };

  const remove = async (id: string) => {
    await notificationsApi.delete(id);
    setNotifications(n => n.filter(x => x.id !== id));
    toast.success('Notification deleted');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Notifications</h1>
              {unreadCount > 0 && <p className="text-xs text-slate-500">{unreadCount} unread</p>}
            </div>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors">
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No notifications</p>
            <p className="text-sm mt-1">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const isRead = !!(n.isRead || n.is_read);
              return (
                <div key={n.id} className={cn(
                  'flex items-start gap-3 p-4 rounded-xl border transition-colors cursor-pointer group',
                  isRead ? 'bg-white border-slate-100' : 'bg-indigo-50/50 border-indigo-100'
                )} onClick={() => !isRead && markRead(n.id)}>
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    {typeIcons[n.type] || typeIcons.system}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn('text-sm font-medium', isRead ? 'text-slate-700' : 'text-slate-900')}>{n.title}</p>
                      <button onClick={e => { e.stopPropagation(); remove(n.id); }}
                        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all flex-shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {format(new Date(n.created_at || n.createdAt), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                  {!isRead && <div className="w-2 h-2 bg-indigo-500 rounded-full flex-shrink-0 mt-2" />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
