// =============================================================================
// HOME PAGE – Landing page with hero, features, course preview
// =============================================================================
import React from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, Video, BarChart2, MessageSquare,
  Shield, CreditCard, Star, ArrowRight, Play,
  Users, BookOpen, Award, Globe
} from 'lucide-react';
import { coursesApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { useEffect, useState } from 'react';

const features = [
  { icon: <BookOpen className="w-6 h-6" />, title: 'Rich Course Catalog', desc: 'Browse hundreds of courses across technology, design, business, and more.', color: 'bg-indigo-100 text-indigo-600' },
  { icon: <Video className="w-6 h-6" />, title: 'Live Virtual Classes', desc: 'Join interactive live sessions with instructors and peers in real-time.', color: 'bg-violet-100 text-violet-600' },
  { icon: <BarChart2 className="w-6 h-6" />, title: 'Progress Tracking', desc: 'Monitor your learning journey with detailed progress analytics.', color: 'bg-emerald-100 text-emerald-600' },
  { icon: <MessageSquare className="w-6 h-6" />, title: 'Discussion Forums', desc: 'Collaborate and discuss with instructors and fellow students.', color: 'bg-amber-100 text-amber-600' },
  { icon: <Shield className="w-6 h-6" />, title: 'Secure Authentication', desc: 'JWT-based auth with role-based access control keeps your data safe.', color: 'bg-rose-100 text-rose-600' },
  { icon: <CreditCard className="w-6 h-6" />, title: 'Easy Payments', desc: 'Enroll in paid courses with our secure mock payment gateway.', color: 'bg-sky-100 text-sky-600' },
];

const stats = [
  { label: 'Active Students', value: '12,000+', icon: <Users className="w-5 h-5" /> },
  { label: 'Courses Available', value: '500+', icon: <BookOpen className="w-5 h-5" /> },
  { label: 'Expert Instructors', value: '150+', icon: <Award className="w-5 h-5" /> },
  { label: 'Countries Reached', value: '80+', icon: <Globe className="w-5 h-5" /> },
];

export const HomePage: React.FC = () => {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(() => {
    coursesApi.getAll().then(all => setCourses(all.slice(0, 3))).catch(() => {});
  }, []);

  const levelColors: Record<string, string> = {
    Beginner: 'bg-emerald-100 text-emerald-700',
    Intermediate: 'bg-amber-100 text-amber-700',
    Advanced: 'bg-rose-100 text-rose-700',
  };

  return (
    <div className="bg-white">
      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900 text-white overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm mb-6">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>Rated #1 Online Learning Platform 2024</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6">
              Learn Without{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
                Limits
              </span>
            </h1>
            <p className="text-lg md:text-xl text-indigo-200 mb-8 leading-relaxed">
              Access world-class courses, join live virtual classes, track your progress,
              and connect with expert instructors. Your future starts here.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              {user ? (
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 bg-white text-indigo-700 font-bold px-8 py-4 rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
                >
                  Browse Courses <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 bg-white text-indigo-700 font-bold px-8 py-4 rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
                  >
                    Start Learning Free <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-2 border border-white/30 text-white font-semibold px-8 py-4 rounded-xl hover:bg-white/10 transition-colors"
                  >
                    <Play className="w-5 h-5" /> Browse Courses
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ─────────────────────────────────────────────────────────────── */}
      <section className="border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl mb-3">
                  {stat.icon}
                </div>
                <div className="text-3xl font-extrabold text-slate-900">{stat.value}</div>
                <div className="text-sm text-slate-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              Our platform provides all the tools and resources required for an exceptional learning experience.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-md hover:-translate-y-1 transition-all duration-200">
                <div className={`inline-flex p-3 rounded-xl mb-4 ${f.color}`}>
                  {f.icon}
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Courses ──────────────────────────────────────────────────── */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Featured Courses</h2>
              <p className="text-slate-500">Start with our most popular courses</p>
            </div>
            <Link
              to="/courses"
              className="flex items-center gap-2 text-indigo-600 font-semibold hover:gap-3 transition-all text-sm"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {courses.map(course => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
              >
                {/* Thumbnail */}
                <div className="h-40 bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-white/50" />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${levelColors[course.level]}`}>
                      {course.level}
                    </span>
                    <span className="text-xs text-slate-400">{course.category}</span>
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">by {course.instructorName || course.instructor_name}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">{course.totalLessons || course.total_lessons} lessons · {course.duration}</span>
                    <span className="font-bold text-indigo-600">
                      {course.price === 0 ? 'Free' : `$${course.price}`}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-r from-indigo-600 to-violet-600">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Your Learning Journey?
          </h2>
          <p className="text-indigo-200 text-lg mb-8">
            Join over 12,000 students who are advancing their careers with EduLearn.
          </p>
          {!user && (
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-white text-indigo-700 font-bold px-10 py-4 rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
            >
              Get Started for Free <ArrowRight className="w-5 h-5" />
            </Link>
          )}
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────────── */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="text-white font-bold text-lg">EduLearn</span>
            </div>
            <p className="text-sm">© 2024 EduLearn. Online Learning Platform. Academic Project.</p>
            <div className="flex gap-4 text-sm">
              <span className="hover:text-white cursor-pointer transition-colors">Privacy</span>
              <span className="hover:text-white cursor-pointer transition-colors">Terms</span>
              <span className="hover:text-white cursor-pointer transition-colors">Contact</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
