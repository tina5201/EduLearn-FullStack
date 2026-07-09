// =============================================================================
// DISCUSSION PAGE – Real API, per-course discussion threads
// =============================================================================
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare, Send, ChevronDown, ChevronUp, Loader2, Plus } from 'lucide-react';
import { discussionsApi, coursesApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { cn } from '../../utils/cn';

export const DiscussionPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuthStore();
  const [threads, setThreads]   = useState<any[]>([]);
  const [courseTitle, setCourseTitle] = useState('');
  const [loading, setLoading]   = useState(true);
  const [expandedThreadId, setExpandedThreadId] = useState<string | null>(null);
  const [repliesMap, setRepliesMap]   = useState<Record<string, any[]>>({});
  const [loadingReplies, setLoadingReplies] = useState<string | null>(null);
  const [replyContent, setReplyContent]   = useState<Record<string, string>>({});
  const [submittingReply, setSubmittingReply] = useState<string | null>(null);
  // New thread form
  const [showNewThread, setShowNewThread] = useState(false);
  const [newTitle, setNewTitle]   = useState('');
  const [newContent, setNewContent] = useState('');
  const [creating, setCreating]   = useState(false);

  useEffect(() => {
    if (!courseId) return;
    const load = async () => {
      try {
        const [t, c] = await Promise.all([
          discussionsApi.getThreads(courseId),
          coursesApi.getById(courseId),
        ]);
        setThreads(t);
        setCourseTitle(c.title);
      } catch (e: any) { toast.error(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, [courseId]);

  const toggleThread = async (threadId: string) => {
    if (expandedThreadId === threadId) { setExpandedThreadId(null); return; }
    setExpandedThreadId(threadId);
    if (repliesMap[threadId]) return; // already loaded
    setLoadingReplies(threadId);
    try {
      const replies = await discussionsApi.getReplies(courseId!, threadId);
      setRepliesMap(m => ({ ...m, [threadId]: replies }));
    } catch (e: any) { toast.error(e.message); }
    finally { setLoadingReplies(null); }
  };

  const handleReply = async (threadId: string) => {
    const content = replyContent[threadId]?.trim();
    if (!content) return;
    setSubmittingReply(threadId);
    try {
      const reply = await discussionsApi.reply(courseId!, threadId, content);
      setRepliesMap(m => ({ ...m, [threadId]: [...(m[threadId] || []), reply] }));
      setReplyContent(r => ({ ...r, [threadId]: '' }));
      // Update reply count on thread
      setThreads(ts => ts.map(t => t.id === threadId ? { ...t, replyCount: (t.replyCount || 0) + 1 } : t));
    } catch (e: any) { toast.error(e.message); }
    finally { setSubmittingReply(null); }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setCreating(true);
    try {
      const thread = await discussionsApi.createThread(courseId!, { title: newTitle.trim(), content: newContent.trim() });
      setThreads(ts => [thread, ...ts]);
      setNewTitle(''); setNewContent(''); setShowNewThread(false);
      toast.success('Thread created!');
    } catch (e: any) { toast.error(e.message); }
    finally { setCreating(false); }
  };

  const roleColors: Record<string, string> = {
    instructor: 'bg-violet-100 text-violet-700',
    admin:      'bg-red-100 text-red-700',
    student:    'bg-slate-100 text-slate-600',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Discussions</h1>
            {courseTitle && <p className="text-sm text-slate-500 mt-0.5">{courseTitle}</p>}
          </div>
          {user && (
            <button onClick={() => setShowNewThread(s => !s)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
              <Plus className="w-4 h-4" /> New Thread
            </button>
          )}
        </div>

        {/* New Thread Form */}
        {showNewThread && (
          <form onSubmit={handleCreateThread} className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
            <h3 className="font-semibold text-slate-900 mb-3">Start a new discussion</h3>
            <input value={newTitle} onChange={e => setNewTitle(e.target.value)}
              placeholder="Thread title" required
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <textarea value={newContent} onChange={e => setNewContent(e.target.value)}
              placeholder="Describe your question or topic..." required rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
            <div className="flex gap-2">
              <button type="submit" disabled={creating}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60">
                {creating ? 'Posting...' : 'Post Thread'}
              </button>
              <button type="button" onClick={() => setShowNewThread(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors">
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
        ) : threads.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium text-slate-600">No discussions yet</p>
            <p className="text-sm mt-1">Start the first discussion thread!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {threads.map(thread => {
              const expanded = expandedThreadId === thread.id;
              const replies = repliesMap[thread.id] || [];
              return (
                <div key={thread.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  {/* Thread header */}
                  <div className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold">
                        {(thread.userName || thread.user_name || 'U')[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="font-medium text-sm text-slate-900">{thread.userName || thread.user_name}</span>
                          <span className={cn('text-xs px-1.5 py-0.5 rounded-full', roleColors[thread.userRole || thread.user_role || 'student'])}>
                            {thread.userRole || thread.user_role}
                          </span>
                          <span className="text-xs text-slate-400">
                            {format(new Date(thread.created_at || thread.createdAt), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        {thread.title && <h3 className="font-semibold text-slate-900 mb-1">{thread.title}</h3>}
                        <p className="text-sm text-slate-600">{thread.content}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-3 pl-12">
                      <button onClick={() => toggleThread(thread.id)}
                        className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600 transition-colors">
                        <MessageSquare className="w-3.5 h-3.5" />
                        {thread.replyCount || replies.length} {(thread.replyCount || replies.length) === 1 ? 'reply' : 'replies'}
                        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  {/* Replies */}
                  {expanded && (
                    <div className="border-t border-slate-100 bg-slate-50/50">
                      {loadingReplies === thread.id ? (
                        <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-indigo-400" /></div>
                      ) : (
                        <>
                          {replies.map(reply => (
                            <div key={reply.id} className="flex items-start gap-3 px-5 py-3 border-b border-slate-100 last:border-0">
                              <div className="w-7 h-7 bg-gradient-to-br from-slate-400 to-slate-600 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
                                {(reply.userName || reply.user_name || 'U')[0].toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                  <span className="font-medium text-xs text-slate-800">{reply.userName || reply.user_name}</span>
                                  <span className={cn('text-xs px-1.5 py-0.5 rounded-full', roleColors[reply.userRole || reply.user_role || 'student'])}>
                                    {reply.userRole || reply.user_role}
                                  </span>
                                  <span className="text-xs text-slate-400">{format(new Date(reply.created_at), 'MMM d, h:mm a')}</span>
                                </div>
                                <p className="text-sm text-slate-600">{reply.content}</p>
                              </div>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Reply input */}
                      {user && (
                        <div className="flex gap-2 px-5 py-3">
                          <input
                            value={replyContent[thread.id] || ''}
                            onChange={e => setReplyContent(r => ({ ...r, [thread.id]: e.target.value }))}
                            placeholder="Write a reply..."
                            className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleReply(thread.id); } }}
                          />
                          <button onClick={() => handleReply(thread.id)}
                            disabled={submittingReply === thread.id || !(replyContent[thread.id]?.trim())}
                            className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-40">
                            {submittingReply === thread.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                          </button>
                        </div>
                      )}
                    </div>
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
