// =============================================================================
// APP.TSX – Root component with routing, auth initialization, and layout
// Backend: Express + SQLite (server/) | Frontend: React + Vite + TypeScript
// =============================================================================
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Auth store (now backed by real JWT API)
import { useAuthStore } from './store/authStore';

// AI Chatbot
import { AIChatbot } from './components/Aichatbot';

// Layout
import { Navbar } from './components/layout/Navbar';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';

// Pages
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CourseCatalogPage } from './pages/courses/CourseCatalogPage';
import { CourseDetailPage } from './pages/courses/CourseDetailPage';
import { DiscussionPage } from './pages/courses/DiscussionPage';
import { LiveSessionsPage } from './pages/LiveSessionsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage, SettingsPage } from './pages/ProfilePage';

// Admin pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';

// Instructor pages
import { InstructorDashboard } from './pages/instructor/InstructorDashboard';
import { InstructorCoursesPage } from './pages/instructor/InstructorCoursesPage';
import { InstructorLiveSessionsPage } from './pages/instructor/InstructorLiveSessionsPage';

// Student pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentMyCoursesPage } from './pages/student/StudentMyCoursesPage';
import { StudentProgressPage } from './pages/student/StudentProgressPage';
import { StudentPaymentsPage } from './pages/student/StudentPaymentsPage';

export default function App() {
  const { initAuth } = useAuthStore();

  // On startup: restore session from JWT stored in localStorage
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { background: '#1e293b', color: '#f1f5f9', borderRadius: '12px', fontSize: '14px' },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <div className="min-h-screen bg-slate-50">
        <Routes>
          {/* Auth pages (no navbar) */}
          <Route path="/login"    element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
          <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

          {/* Public pages */}
          <Route path="/"                           element={<><Navbar /><HomePage /></>} />
          <Route path="/courses"                    element={<><Navbar /><CourseCatalogPage /></>} />
          <Route path="/courses/:courseId"          element={<><Navbar /><CourseDetailPage /></>} />
          <Route path="/courses/:courseId/learn"    element={<><Navbar /><CourseDetailPage /></>} />
          <Route path="/live-sessions"              element={<><Navbar /><LiveSessionsPage /></>} />

          {/* Protected (any authenticated user) */}
          <Route path="/courses/:courseId/discuss"  element={<ProtectedRoute><><Navbar /><DiscussionPage /></></ProtectedRoute>} />
          <Route path="/profile"                    element={<ProtectedRoute><><Navbar /><ProfilePage /></></ProtectedRoute>} />
          <Route path="/settings"                   element={<ProtectedRoute><><Navbar /><SettingsPage /></></ProtectedRoute>} />
          <Route path="/notifications"              element={<ProtectedRoute><><Navbar /><NotificationsPage /></></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin"              element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminDashboard /></></ProtectedRoute>} />
          <Route path="/admin/users"        element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminUsersPage /></></ProtectedRoute>} />
          <Route path="/admin/courses"      element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminCoursesPage /></></ProtectedRoute>} />
          <Route path="/admin/enrollments"  element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminDashboard /></></ProtectedRoute>} />
          <Route path="/admin/payments"     element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminDashboard /></></ProtectedRoute>} />
          <Route path="/admin/live-sessions" element={<ProtectedRoute roles={['admin']}><><Navbar /><LiveSessionsPage /></></ProtectedRoute>} />
          <Route path="/admin/analytics"    element={<ProtectedRoute roles={['admin']}><><Navbar /><AdminDashboard /></></ProtectedRoute>} />

          {/* Instructor */}
          <Route path="/instructor"                element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorDashboard /></></ProtectedRoute>} />
          <Route path="/instructor/courses"        element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorCoursesPage /></></ProtectedRoute>} />
          <Route path="/instructor/courses/new"    element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorCoursesPage /></></ProtectedRoute>} />
          <Route path="/instructor/live-sessions"  element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorLiveSessionsPage /></></ProtectedRoute>} />
          <Route path="/instructor/students"       element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorDashboard /></></ProtectedRoute>} />
          <Route path="/instructor/earnings"       element={<ProtectedRoute roles={['instructor']}><><Navbar /><InstructorDashboard /></></ProtectedRoute>} />

          {/* Student */}
          <Route path="/student"              element={<ProtectedRoute roles={['student']}><><Navbar /><StudentDashboard /></></ProtectedRoute>} />
          <Route path="/student/my-courses"   element={<ProtectedRoute roles={['student']}><><Navbar /><StudentMyCoursesPage /></></ProtectedRoute>} />
          <Route path="/student/progress"     element={<ProtectedRoute roles={['student']}><><Navbar /><StudentProgressPage /></></ProtectedRoute>} />
          <Route path="/student/discussions"  element={<ProtectedRoute roles={['student']}><><Navbar /><StudentMyCoursesPage /></></ProtectedRoute>} />
          <Route path="/student/payments"     element={<ProtectedRoute roles={['student']}><><Navbar /><StudentPaymentsPage /></></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* AI Chatbot — visible on every page (bottom-right corner) */}
        <AIChatbot />
      </div>
    </BrowserRouter>
  );
}