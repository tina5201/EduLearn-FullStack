// =============================================================================
// COURSE DETAIL PAGE – Real API with enrollment + payment + video player
// =============================================================================
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  BookOpen, Clock, Users, CheckCircle, Lock,
  Play, Loader2, ShoppingCart, MessageSquare
} from 'lucide-react';
import { coursesApi, enrollmentsApi, progressApi } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/ui/Card';
import { PaymentModal } from '../../components/PaymentModal';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

// =============================================================================
// VIDEO PLAYER
// Supports: YouTube, Vimeo, direct MP4/WebM, Google Drive, Loom, any iframe.
// Shows a friendly placeholder when no videoUrl is set on the lesson.
// =============================================================================
interface VideoPlayerProps { url: string; title: string; }

const VideoPlayer: React.FC<VideoPlayerProps> = ({ url, title }) => {
  // ── No URL → placeholder ───────────────────────────────────────────────
  if (!url || !url.trim()) {
    return (
      <div className="mb-4 aspect-video bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-300">
        <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-sm">
          <Play className="w-7 h-7 text-slate-400 ml-1" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-slate-500">No video for this lesson</p>
          <p className="text-xs text-slate-400 mt-0.5">Read the lesson content below</p>
        </div>
      </div>
    );
  }

  // ── YouTube: youtu.be/ID or youtube.com/watch?v=ID or /embed/ID ─────────
  const ytId = url.match(/(?:v=|embed\/|youtu\.be\/)([\w-]{11})/)?.[1];
  if (ytId) {
    return (
      <div className="mb-4 aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-lg">
        <iframe
          src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
          className="w-full h-full border-0"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          title={title}
          loading="lazy"
        />
      </div>
    );
  }

  // ── Vimeo: vimeo.com/123456 ──────────────────────────────────────────────
  const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
  if (vimeoId) {
    return (
      <div className="mb-4 aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-lg">
        <iframe
          src={`https://player.vimeo.com/video/${vimeoId}?dnt=1`}
          className="w-full h-full border-0"
          allowFullScreen
          allow="autoplay; fullscreen; picture-in-picture"
          title={title}
          loading="lazy"
        />
      </div>
    );
  }

  // ── Direct MP4 / WebM / OGG file ────────────────────────────────────────
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return (
      <div className="mb-4 aspect-video bg-black rounded-xl overflow-hidden shadow-lg">
        <video className="w-full h-full" controls controlsList="nodownload" preload="metadata" title={title}>
          <source src={url} type="video/mp4" />
          <p className="text-white text-sm p-4">Your browser does not support video playback.</p>
        </video>
      </div>
    );
  }

  // ── Fallback: Google Drive, Loom, Dailymotion, custom embed ─────────────
  return (
    <div className="mb-4 aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-lg">
      <iframe
        src={url}
        className="w-full h-full border-0"
        allowFullScreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        title={title}
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />
    </div>
  );
};

// =============================================================================
// COURSE DETAIL PAGE
// =============================================================================
export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [course, setCourse]           = useState<any>(null);
  const [lessons, setLessons]         = useState<any[]>([]);
  const [progress, setProgress]       = useState<any>(null);
  const [enrolled, setEnrolled]       = useState(false);
  const [loading, setLoading]         = useState(true);
  const [enrolling, setEnrolling]     = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [activeLesson, setActiveLesson] = useState<any>(null);

  useEffect(() => {
    if (!courseId) return;
    const load = async () => {
      try {
        const c = await coursesApi.getById(courseId);
        setCourse(c);
        setLessons(c.lessons || []);

        if (user) {
          const myEnrs = await enrollmentsApi.getMyEnrollments();
          const isEnrolled = myEnrs.some(
            (e: any) => e.courseId === courseId || e.course_id === courseId
          );
          setEnrolled(isEnrolled);

          if (isEnrolled) {
            try {
              const fullLessons = await coursesApi.getLessons(courseId);
              setLessons(fullLessons);
              const prog = await progressApi.getCourseProgress(courseId);
              setProgress(prog);
              if (fullLessons.length > 0) setActiveLesson(fullLessons[0]);
            } catch (e) { console.error(e); }
          }
        }
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId, user]);

  const handleEnrollFree = async () => {
    if (!user) { navigate('/login'); return; }
    setEnrolling(true);
    try {
      await enrollmentsApi.enroll(courseId!);
      setEnrolled(true);
      toast.success('Enrolled successfully! 🎉');
      const fullLessons = await coursesApi.getLessons(courseId!);
      setLessons(fullLessons);
      if (fullLessons.length > 0) setActiveLesson(fullLessons[0]);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setEnrolling(false);
    }
  };

  const handlePaymentSuccess = (_payment: any) => {
    setEnrolled(true);
    setShowPayment(false);
    toast.success('Payment successful! You are now enrolled. 🎉');
    coursesApi.getLessons(courseId!).then(ls => {
      setLessons(ls);
      if (ls.length > 0) setActiveLesson(ls[0]);
    });
  };

  const handleCompleteLesson = async (lessonId: string) => {
    if (!user || !enrolled) return;
    try {
      const result = await progressApi.completeLesson(courseId!, lessonId);
      setProgress((prev: any) => ({
        ...prev,
        percent: result.courseProgress,
        completedLessons: [...(prev?.completedLessons || []), { lessonId }],
      }));
      toast.success(`Lesson completed! Progress: ${result.courseProgress}%`);
    } catch (e: any) { toast.error(e.message); }
  };

  const isLessonComplete = (lessonId: string) =>
    progress?.completedLessons?.some(
      (l: any) => l.lessonId === lessonId || l.lesson_id === lessonId
    );

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
    </div>
  );

  if (!course) return (
    <div className="min-h-screen flex items-center justify-center text-slate-500 gap-2">
      Course not found.
      <Link to="/courses" className="text-indigo-600 hover:underline">Back to catalog</Link>
    </div>
  );

  const levelColors: Record<string, 'success' | 'warning' | 'error'> = {
    Beginner: 'success', Intermediate: 'warning', Advanced: 'error',
  };
  const isInstructorOrAdmin = user && ['instructor', 'admin'].includes(user.role);

  return (
    <div className="min-h-screen bg-slate-50">
      {showPayment && (
        <PaymentModal
          course={course}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Left: Info + Lesson Player + Curriculum ─────────────────── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Course header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant={levelColors[course.level] || 'default'}>{course.level}</Badge>
                <span className="text-sm text-slate-400">{course.category}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">{course.title}</h1>
              <p className="text-slate-600 text-sm mb-4">{course.description}</p>
              <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />{course.enrollmentCount || 0} students
                </span>
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  {course.totalLessons || course.total_lessons} lessons
                </span>
                {course.duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />{course.duration}
                  </span>
                )}
              </div>
              {(course.tags || []).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {course.tags.map((t: string) => (
                    <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-sm font-medium text-slate-900">
                  Instructor:{' '}
                  <span className="text-indigo-600">
                    {course.instructorName || course.instructor_name}
                  </span>
                </p>
                {(course.instructorBio || course.instructor_bio) && (
                  <p className="text-xs text-slate-500 mt-1">
                    {course.instructorBio || course.instructor_bio}
                  </p>
                )}
              </div>
            </div>

            {/* ── Active Lesson Player (only when enrolled) ─────────────── */}
            {enrolled && activeLesson && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                {/* Lesson header */}
                <div className="flex items-start justify-between mb-4 gap-3">
                  <div>
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-1">Now Playing</p>
                    <h2 className="font-semibold text-slate-900 text-lg">{activeLesson.title}</h2>
                    {activeLesson.duration && (
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {activeLesson.duration}
                      </p>
                    )}
                  </div>
                  {isLessonComplete(activeLesson.id) ? (
                    <span className="flex items-center gap-1.5 text-sm text-emerald-600 font-medium shrink-0">
                      <CheckCircle className="w-4 h-4" /> Completed
                    </span>
                  ) : (
                    <button
                      onClick={() => handleCompleteLesson(activeLesson.id)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-colors shrink-0"
                    >
                      <CheckCircle className="w-4 h-4" /> Mark Complete
                    </button>
                  )}
                </div>

                {/* VIDEO PLAYER – renders for any URL format, placeholder if empty */}
                <VideoPlayer
                  url={activeLesson.videoUrl || activeLesson.video_url || ''}
                  title={activeLesson.title}
                />

                {/* Lesson text content */}
                {activeLesson.content && (
                  <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed">
                    <p>{activeLesson.content}</p>
                  </div>
                )}

                {/* Progress bar */}
                {progress && (
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                      <span>Course Progress</span>
                      <span className="font-medium">{progress.percent}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          progress.percent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                        )}
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {progress.completedCount} / {progress.totalLessons} lessons completed
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Curriculum ────────────────────────────────────────────── */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="font-semibold text-slate-900 mb-4">Course Curriculum</h2>
              <div className="space-y-2">
                {lessons.map((lesson, idx) => {
                  const done    = isLessonComplete(lesson.id);
                  const isActive = activeLesson?.id === lesson.id;
                  const hasVideo = !!(lesson.videoUrl || lesson.video_url);
                  return (
                    <div
                      key={lesson.id}
                      onClick={() => enrolled && setActiveLesson(lesson)}
                      className={cn(
                        'flex items-center gap-3 p-3 rounded-xl transition-colors border',
                        enrolled ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default',
                        isActive ? 'bg-indigo-50 border-indigo-200' : 'border-transparent'
                      )}
                    >
                      {/* Step indicator */}
                      <div className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-medium',
                        done     ? 'bg-emerald-100 text-emerald-600' :
                        isActive ? 'bg-indigo-600 text-white' :
                        enrolled ? 'bg-slate-100 text-slate-600' :
                                   'bg-slate-100 text-slate-400'
                      )}>
                        {done ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : enrolled ? (
                          <Play className="w-4 h-4" />
                        ) : idx === 0 ? (
                          <Play className="w-4 h-4" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                      </div>

                      {/* Title + meta */}
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'text-sm font-medium',
                          isActive ? 'text-indigo-700' : 'text-slate-900'
                        )}>
                          {lesson.title}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {lesson.duration && (
                            <span className="text-xs text-slate-400">{lesson.duration}</span>
                          )}
                          {hasVideo && (
                            <span className="text-xs text-indigo-400 flex items-center gap-0.5">
                              <Play className="w-2.5 h-2.5" /> Video
                            </span>
                          )}
                        </div>
                      </div>

                      {done && <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Right Sidebar: Enroll / Progress ────────────────────────── */}
          <div>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-24">
              {/* Price */}
              <div className="text-center mb-5">
                {course.price === 0 ? (
                  <p className="text-3xl font-bold text-emerald-600">Free</p>
                ) : (
                  <p className="text-3xl font-bold text-slate-900">${course.price}</p>
                )}
              </div>

              {enrolled ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-medium text-emerald-700">You're enrolled!</span>
                  </div>
                  {progress && (
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Progress</span>
                        <span className="font-medium">{progress.percent}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {progress.completedCount || 0} / {progress.totalLessons || 0} lessons
                      </p>
                    </div>
                  )}
                  <Link
                    to={`/courses/${courseId}/discuss`}
                    className="flex items-center justify-center gap-2 w-full py-2.5 border border-slate-200 text-slate-700 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" /> Discussions
                  </Link>
                </div>
              ) : isInstructorOrAdmin ? (
                <div className="text-center text-sm text-slate-500 py-2">
                  {user?.role === 'instructor' ? "You're the instructor" : 'Admin view'}
                </div>
              ) : course.price === 0 ? (
                <button
                  onClick={handleEnrollFree}
                  disabled={enrolling}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60"
                >
                  {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                  {enrolling ? 'Enrolling...' : 'Enroll Free'}
                </button>
              ) : (
                <button
                  onClick={() => user ? setShowPayment(true) : navigate('/login')}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {user ? 'Enroll Now' : 'Login to Enroll'}
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};