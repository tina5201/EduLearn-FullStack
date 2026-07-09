// =============================================================================
// TYPES & INTERFACES – Central type definitions for the entire platform
// =============================================================================

export type UserRole = 'admin' | 'instructor' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  createdAt: string;
  isActive: boolean;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructorId: string;
  instructorName: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  price: number;         // 0 = free
  thumbnail?: string;
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  totalLessons: number;
  duration: string;      // e.g. "12h 30m"
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content: string;
  videoUrl?: string;
  materialUrl?: string;
  order: number;
  duration: string;      // e.g. "45m"
  createdAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  paymentId?: string;
  status: 'active' | 'completed' | 'cancelled';
}

export interface LessonProgress {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completedAt: string;
  isCompleted: boolean;
}

export interface LiveSession {
  id: string;
  courseId: string;
  instructorId: string;
  title: string;
  description: string;
  scheduledAt: string;   // ISO timestamp
  duration: number;      // minutes
  meetingLink: string;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Discussion {
  id: string;
  courseId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  parentId?: string;     // null = top-level thread, set = reply
  title?: string;        // only for top-level threads
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'course' | 'assignment' | 'session' | 'payment' | 'discussion' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  courseId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  method: 'card' | 'paypal' | 'bank';
  transactionId: string;
  createdAt: string;
}

// Auth token payload (JWT simulation)
export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

// API response shapes
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// Dashboard stats
export interface AdminStats {
  totalUsers: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenue: number;
  newUsersThisMonth: number;
  newCoursesThisMonth: number;
}

export interface InstructorStats {
  totalCourses: number;
  totalStudents: number;
  totalRevenue: number;
  totalLiveSessions: number;
}

export interface StudentStats {
  enrolledCourses: number;
  completedCourses: number;
  totalLessonsCompleted: number;
  upcomingSessions: number;
}
