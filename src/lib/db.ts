// =============================================================================
// DATABASE LAYER – SQLite-style persistence using localStorage
// Simulates a real SQLite database with proper schema, relationships, and CRUD.
// In a production deployment this module would be replaced by real SQLite via
// better-sqlite3 on the Node/Express backend; the interface stays identical.
// =============================================================================

import { v4 as uuidv4 } from 'uuid';
import bcryptjs from '../lib/bcrypt';
import type {
  User, Course, Lesson, Enrollment, LessonProgress,
  LiveSession, Discussion, Notification, Payment
} from '../types';

// ---------------------------------------------------------------------------
// Generic table helpers
// ---------------------------------------------------------------------------
const TABLE_PREFIX = 'edulearn_';

function getTable<T>(name: string): T[] {
  try {
    const raw = localStorage.getItem(TABLE_PREFIX + name);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setTable<T>(name: string, data: T[]): void {
  localStorage.setItem(TABLE_PREFIX + name, JSON.stringify(data));
}

function findById<T extends { id: string }>(table: string, id: string): T | undefined {
  return getTable<T>(table).find(r => r.id === id);
}

function insertRecord<T extends { id: string }>(table: string, record: T): T {
  const rows = getTable<T>(table);
  rows.push(record);
  setTable(table, rows);
  return record;
}

function updateRecord<T extends { id: string }>(
  table: string, id: string, updates: Partial<T>
): T | null {
  const rows = getTable<T>(table);
  const idx = rows.findIndex(r => r.id === id);
  if (idx === -1) return null;
  rows[idx] = { ...rows[idx], ...updates };
  setTable(table, rows);
  return rows[idx];
}

function deleteRecord(table: string, id: string): boolean {
  const rows = getTable<{ id: string }>(table);
  const filtered = rows.filter(r => r.id !== id);
  if (filtered.length === rows.length) return false;
  setTable(table, filtered);
  return true;
}

// ---------------------------------------------------------------------------
// DATABASE INITIALISATION – seeds tables once on first load
// ---------------------------------------------------------------------------
export function initDatabase(): void {
  const initialized = localStorage.getItem(TABLE_PREFIX + 'initialized');
  if (initialized) return;

  // ── Seed admin user ─────────────────────────────────────────────────────
  const adminId = uuidv4();
  const instructorId = uuidv4();
  const studentId = uuidv4();
  const instructor2Id = uuidv4();

  const users: User[] = [
    {
      id: adminId,
      name: 'Admin User',
      email: 'admin@edulearn.com',
      passwordHash: bcryptjs.hashSync('Admin@123'),
      role: 'admin',
      bio: 'Platform administrator',
      createdAt: new Date(Date.now() - 90 * 86400000).toISOString(),
      isActive: true,
    },
    {
      id: instructorId,
      name: 'Dr. Sarah Johnson',
      email: 'sarah@edulearn.com',
      passwordHash: bcryptjs.hashSync('Instructor@123'),
      role: 'instructor',
      bio: 'Senior software engineer with 12 years of experience in web development.',
      createdAt: new Date(Date.now() - 80 * 86400000).toISOString(),
      isActive: true,
    },
    {
      id: instructor2Id,
      name: 'Prof. Michael Chen',
      email: 'michael@edulearn.com',
      passwordHash: bcryptjs.hashSync('Instructor@123'),
      role: 'instructor',
      bio: 'Data scientist and ML researcher at a leading tech university.',
      createdAt: new Date(Date.now() - 70 * 86400000).toISOString(),
      isActive: true,
    },
    {
      id: studentId,
      name: 'Alex Martinez',
      email: 'alex@edulearn.com',
      passwordHash: bcryptjs.hashSync('Student@123'),
      role: 'student',
      bio: 'Passionate learner interested in web development and AI.',
      createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
      isActive: true,
    },
  ];
  setTable('users', users);

  // ── Seed courses ─────────────────────────────────────────────────────────
  const course1Id = uuidv4();
  const course2Id = uuidv4();
  const course3Id = uuidv4();
  const course4Id = uuidv4();
  const course5Id = uuidv4();

  const courses: Course[] = [
    {
      id: course1Id,
      title: 'Full-Stack Web Development Bootcamp',
      description: 'Master HTML, CSS, JavaScript, React, Node.js and more. Build real-world projects from scratch in this comprehensive bootcamp.',
      instructorId,
      instructorName: 'Dr. Sarah Johnson',
      category: 'Web Development',
      level: 'Beginner',
      price: 99.99,
      tags: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js'],
      isPublished: true,
      createdAt: new Date(Date.now() - 75 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      totalLessons: 8,
      duration: '42h 15m',
      thumbnail: '',
    },
    {
      id: course2Id,
      title: 'Machine Learning & AI Fundamentals',
      description: 'Explore machine learning algorithms, neural networks, and practical AI applications using Python and TensorFlow.',
      instructorId: instructor2Id,
      instructorName: 'Prof. Michael Chen',
      category: 'Data Science',
      level: 'Intermediate',
      price: 129.99,
      tags: ['Python', 'TensorFlow', 'ML', 'AI', 'Deep Learning'],
      isPublished: true,
      createdAt: new Date(Date.now() - 65 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      totalLessons: 6,
      duration: '38h 00m',
      thumbnail: '',
    },
    {
      id: course3Id,
      title: 'React & TypeScript Mastery',
      description: 'Deep dive into React with TypeScript. Learn hooks, context, state management, and advanced patterns for enterprise apps.',
      instructorId,
      instructorName: 'Dr. Sarah Johnson',
      category: 'Web Development',
      level: 'Advanced',
      price: 0,
      tags: ['React', 'TypeScript', 'Hooks', 'Redux', 'Testing'],
      isPublished: true,
      createdAt: new Date(Date.now() - 55 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      totalLessons: 5,
      duration: '28h 45m',
      thumbnail: '',
    },
    {
      id: course4Id,
      title: 'Cloud Architecture with AWS',
      description: 'Design and deploy scalable cloud solutions using AWS services including EC2, S3, Lambda, RDS, and more.',
      instructorId: instructor2Id,
      instructorName: 'Prof. Michael Chen',
      category: 'Cloud Computing',
      level: 'Advanced',
      price: 149.99,
      tags: ['AWS', 'Cloud', 'DevOps', 'Docker', 'Kubernetes'],
      isPublished: true,
      createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      totalLessons: 7,
      duration: '35h 20m',
      thumbnail: '',
    },
    {
      id: course5Id,
      title: 'UI/UX Design Principles',
      description: 'Learn design thinking, wireframing, prototyping, and user research to create beautiful and functional interfaces.',
      instructorId,
      instructorName: 'Dr. Sarah Johnson',
      category: 'Design',
      level: 'Beginner',
      price: 59.99,
      tags: ['Figma', 'UX', 'UI', 'Prototyping', 'Design Systems'],
      isPublished: true,
      createdAt: new Date(Date.now() - 35 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      totalLessons: 6,
      duration: '22h 10m',
      thumbnail: '',
    },
  ];
  setTable('courses', courses);

  // ── Seed lessons for course1 ─────────────────────────────────────────────
  const lessons: Lesson[] = [
    // Course 1
    { id: uuidv4(), courseId: course1Id, title: 'Introduction to HTML5', content: 'Learn the fundamentals of HTML5 including semantic elements, forms, and accessibility best practices.', order: 1, duration: '45m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'CSS3 & Flexbox Layout', content: 'Master CSS3 with modern layout techniques including Flexbox, Grid, and responsive design patterns.', order: 2, duration: '60m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'JavaScript ES6+ Features', content: 'Deep dive into modern JavaScript with arrow functions, destructuring, async/await, and modules.', order: 3, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'React Fundamentals', content: 'Introduction to React components, JSX, props, state, and the component lifecycle.', order: 4, duration: '75m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'React Hooks Deep Dive', content: 'Explore useState, useEffect, useContext, useReducer, and custom hooks for managing state.', order: 5, duration: '80m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'Node.js & Express API', content: 'Build RESTful APIs with Node.js and Express including middleware, routing, and error handling.', order: 6, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'Database Integration with SQLite', content: 'Connect your Express app to SQLite, design schemas, and perform CRUD operations.', order: 7, duration: '70m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course1Id, title: 'Deployment & DevOps Basics', content: 'Deploy your full-stack app using Docker, Nginx, and cloud hosting platforms.', order: 8, duration: '60m', createdAt: new Date().toISOString() },
    // Course 2
    { id: uuidv4(), courseId: course2Id, title: 'Python for Data Science', content: 'Master NumPy, Pandas, and Matplotlib for data manipulation and visualization.', order: 1, duration: '60m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course2Id, title: 'Supervised Learning Algorithms', content: 'Understand linear regression, logistic regression, decision trees, and SVMs.', order: 2, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course2Id, title: 'Neural Networks & Deep Learning', content: 'Build neural networks from scratch and implement them with TensorFlow/Keras.', order: 3, duration: '120m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course2Id, title: 'Natural Language Processing', content: 'Text processing, sentiment analysis, and transformer models for NLP tasks.', order: 4, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course2Id, title: 'Computer Vision with CNNs', content: 'Image classification, object detection, and transfer learning with CNN architectures.', order: 5, duration: '100m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course2Id, title: 'ML Model Deployment', content: 'Deploy machine learning models as REST APIs using Flask and Docker.', order: 6, duration: '80m', createdAt: new Date().toISOString() },
    // Course 3
    { id: uuidv4(), courseId: course3Id, title: 'TypeScript Fundamentals', content: 'Types, interfaces, generics, decorators, and advanced TypeScript patterns.', order: 1, duration: '70m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course3Id, title: 'Advanced React Patterns', content: 'HOCs, render props, compound components, and performance optimisation.', order: 2, duration: '85m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course3Id, title: 'State Management with Zustand', content: 'Global state management with Zustand, Redux Toolkit, and React Query.', order: 3, duration: '75m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course3Id, title: 'Testing React Applications', content: 'Unit tests, integration tests, and E2E testing with Jest, RTL, and Playwright.', order: 4, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course3Id, title: 'Performance Optimization', content: 'Code splitting, lazy loading, memoization, and web vitals optimization.', order: 5, duration: '65m', createdAt: new Date().toISOString() },
    // Course 4 - some lessons
    { id: uuidv4(), courseId: course4Id, title: 'AWS Core Services', content: 'EC2, S3, VPC, IAM, and Route53 fundamentals for cloud architects.', order: 1, duration: '80m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'Serverless with Lambda', content: 'Build serverless applications with AWS Lambda, API Gateway, and DynamoDB.', order: 2, duration: '90m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'Containerization with Docker', content: 'Container basics, Docker Compose, and ECR for container registry.', order: 3, duration: '75m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'Kubernetes Orchestration', content: 'Deploy and manage containerized workloads with EKS and Kubernetes.', order: 4, duration: '100m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'CI/CD Pipelines', content: 'Automate deployments with CodePipeline, CodeBuild, and GitHub Actions.', order: 5, duration: '70m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'Monitoring & Observability', content: 'CloudWatch, X-Ray, and third-party APM tools for production monitoring.', order: 6, duration: '60m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course4Id, title: 'Cloud Security Best Practices', content: 'IAM policies, KMS, WAF, Shield, and security compliance frameworks.', order: 7, duration: '80m', createdAt: new Date().toISOString() },
    // Course 5
    { id: uuidv4(), courseId: course5Id, title: 'Design Thinking Process', content: 'Empathize, define, ideate, prototype, and test – the human-centered design approach.', order: 1, duration: '50m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course5Id, title: 'Wireframing & Prototyping', content: 'Low-fi to hi-fi prototypes using Figma with interactive components and flows.', order: 2, duration: '70m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course5Id, title: 'Typography & Color Theory', content: 'Font pairing, color psychology, contrast ratios, and accessibility guidelines.', order: 3, duration: '55m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course5Id, title: 'Design Systems & Component Libraries', content: 'Build scalable design systems with atomic design, tokens, and documentation.', order: 4, duration: '80m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course5Id, title: 'User Research & Usability Testing', content: 'Research methods, usability testing, A/B testing, and metrics analysis.', order: 5, duration: '65m', createdAt: new Date().toISOString() },
    { id: uuidv4(), courseId: course5Id, title: 'Portfolio & Career Development', content: 'Build a standout design portfolio and ace UX interviews at top companies.', order: 6, duration: '45m', createdAt: new Date().toISOString() },
  ];
  setTable('lessons', lessons);

  // ── Seed enrollments ─────────────────────────────────────────────────────
  const payId1 = uuidv4();
  const payId2 = uuidv4();
  const enr1Id = uuidv4();
  const enr2Id = uuidv4();
  const enr3Id = uuidv4();

  const enrollments: Enrollment[] = [
    { id: enr1Id, userId: studentId, courseId: course1Id, enrolledAt: new Date(Date.now() - 55 * 86400000).toISOString(), paymentId: payId1, status: 'active' },
    { id: enr2Id, userId: studentId, courseId: course3Id, enrolledAt: new Date(Date.now() - 45 * 86400000).toISOString(), status: 'active' },
    { id: enr3Id, userId: studentId, courseId: course2Id, enrolledAt: new Date(Date.now() - 30 * 86400000).toISOString(), paymentId: payId2, status: 'active' },
  ];
  setTable('enrollments', enrollments);

  // ── Seed lesson progress ─────────────────────────────────────────────────
  const progressEntries: LessonProgress[] = [];
  const course1Lessons = lessons.filter(l => l.courseId === course1Id);
  // Student completed first 5 lessons of course1
  course1Lessons.slice(0, 5).forEach(l => {
    progressEntries.push({
      id: uuidv4(), userId: studentId, courseId: course1Id,
      lessonId: l.id, isCompleted: true,
      completedAt: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString(),
    });
  });
  // Student completed first 2 lessons of course3
  const course3Lessons = lessons.filter(l => l.courseId === course3Id);
  course3Lessons.slice(0, 2).forEach(l => {
    progressEntries.push({
      id: uuidv4(), userId: studentId, courseId: course3Id,
      lessonId: l.id, isCompleted: true,
      completedAt: new Date(Date.now() - Math.random() * 20 * 86400000).toISOString(),
    });
  });
  setTable('lesson_progress', progressEntries);

  // ── Seed live sessions ───────────────────────────────────────────────────
  const liveSessions: LiveSession[] = [
    {
      id: uuidv4(), courseId: course1Id, instructorId,
      title: 'React Hooks Q&A Session',
      description: 'Live Q&A covering common pitfalls and best practices with React hooks.',
      scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
      duration: 60, meetingLink: 'https://meet.google.com/abc-defg-hij',
      status: 'scheduled', createdAt: new Date().toISOString(),
    },
    {
      id: uuidv4(), courseId: course2Id, instructorId: instructor2Id,
      title: 'Neural Networks Workshop',
      description: 'Hands-on workshop building a simple neural network from scratch.',
      scheduledAt: new Date(Date.now() + 5 * 86400000).toISOString(),
      duration: 90, meetingLink: 'https://zoom.us/j/123456789',
      status: 'scheduled', createdAt: new Date().toISOString(),
    },
    {
      id: uuidv4(), courseId: course1Id, instructorId,
      title: 'Node.js API Building Session',
      description: 'Build a complete REST API with Express and SQLite in real-time.',
      scheduledAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      duration: 75, meetingLink: 'https://meet.google.com/xyz-uvwx-yz',
      status: 'completed', createdAt: new Date().toISOString(),
    },
    {
      id: uuidv4(), courseId: course3Id, instructorId,
      title: 'TypeScript Advanced Types',
      description: 'Deep dive into conditional types, mapped types, and template literals.',
      scheduledAt: new Date(Date.now() + 8 * 86400000).toISOString(),
      duration: 60, meetingLink: 'https://meet.google.com/def-ghij-kl',
      status: 'scheduled', createdAt: new Date().toISOString(),
    },
  ];
  setTable('live_sessions', liveSessions);

  // ── Seed discussions ─────────────────────────────────────────────────────
  const disc1Id = uuidv4();
  const disc2Id = uuidv4();
  const discussions: Discussion[] = [
    {
      id: disc1Id, courseId: course1Id, userId: studentId,
      userName: 'Alex Martinez', userRole: 'student',
      title: 'Question about React useEffect cleanup',
      content: 'Hi! I\'m confused about when to return a cleanup function from useEffect. Can someone explain the use cases?',
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
    {
      id: uuidv4(), courseId: course1Id, userId: instructorId,
      userName: 'Dr. Sarah Johnson', userRole: 'instructor',
      parentId: disc1Id,
      content: 'Great question! You return a cleanup function when you need to cancel subscriptions, clear timers, or unsubscribe from events when the component unmounts or before the next effect runs.',
      createdAt: new Date(Date.now() - 9 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 9 * 86400000).toISOString(),
    },
    {
      id: disc2Id, courseId: course2Id, userId: studentId,
      userName: 'Alex Martinez', userRole: 'student',
      title: 'Difference between supervised and unsupervised learning',
      content: 'Can someone explain the key differences between supervised and unsupervised learning with practical examples?',
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    },
    {
      id: uuidv4(), courseId: course2Id, userId: instructor2Id,
      userName: 'Prof. Michael Chen', userRole: 'instructor',
      parentId: disc2Id,
      content: 'Supervised learning uses labeled data to train models (e.g., classification, regression). Unsupervised learning finds patterns in unlabeled data (e.g., clustering, dimensionality reduction). Think of it as learning with a teacher vs. self-discovery!',
      createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    },
  ];
  setTable('discussions', discussions);

  // ── Seed payments ────────────────────────────────────────────────────────
  const payments: Payment[] = [
    {
      id: payId1, userId: studentId, courseId: course1Id,
      amount: 99.99, currency: 'USD', status: 'completed',
      method: 'card', transactionId: 'txn_' + uuidv4().slice(0, 12),
      createdAt: new Date(Date.now() - 55 * 86400000).toISOString(),
    },
    {
      id: payId2, userId: studentId, courseId: course2Id,
      amount: 129.99, currency: 'USD', status: 'completed',
      method: 'paypal', transactionId: 'txn_' + uuidv4().slice(0, 12),
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
  ];
  setTable('payments', payments);

  // ── Seed notifications ───────────────────────────────────────────────────
  const notifications: Notification[] = [
    {
      id: uuidv4(), userId: studentId, type: 'session',
      title: 'Upcoming Live Session',
      message: 'React Hooks Q&A Session starts in 2 days. Click to join.',
      isRead: false, link: '/live-sessions',
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
    {
      id: uuidv4(), userId: studentId, type: 'course',
      title: 'New Course Available',
      message: 'UI/UX Design Principles is now available. Enroll today!',
      isRead: false, link: '/courses',
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
    {
      id: uuidv4(), userId: studentId, type: 'payment',
      title: 'Payment Successful',
      message: 'Your enrollment in Machine Learning & AI Fundamentals is confirmed.',
      isRead: true, link: '/my-courses',
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      id: uuidv4(), userId: studentId, type: 'discussion',
      title: 'New Reply in Discussion',
      message: 'Dr. Sarah Johnson replied to your question about React useEffect.',
      isRead: true, link: '/courses/' + course1Id + '/discuss',
      createdAt: new Date(Date.now() - 9 * 86400000).toISOString(),
    },
  ];
  setTable('notifications', notifications);

  localStorage.setItem(TABLE_PREFIX + 'initialized', '1');
}

// =============================================================================
// USER REPOSITORY
// =============================================================================
export const UserRepo = {
  findAll: (): User[] => getTable<User>('users'),

  findById: (id: string): User | undefined => findById<User>('users', id),

  findByEmail: (email: string): User | undefined =>
    getTable<User>('users').find(u => u.email.toLowerCase() === email.toLowerCase()),

  create: (data: Omit<User, 'id' | 'createdAt'>): User => {
    const user: User = { ...data, id: uuidv4(), createdAt: new Date().toISOString() };
    return insertRecord('users', user);
  },

  update: (id: string, updates: Partial<User>): User | null =>
    updateRecord<User>('users', id, updates),

  delete: (id: string): boolean => deleteRecord('users', id),

  count: (): number => getTable<User>('users').length,

  countByRole: (role: string): number =>
    getTable<User>('users').filter(u => u.role === role).length,
};

// =============================================================================
// COURSE REPOSITORY
// =============================================================================
export const CourseRepo = {
  findAll: (publishedOnly = false): Course[] => {
    const courses = getTable<Course>('courses');
    return publishedOnly ? courses.filter(c => c.isPublished) : courses;
  },

  findById: (id: string): Course | undefined => findById<Course>('courses', id),

  findByInstructor: (instructorId: string): Course[] =>
    getTable<Course>('courses').filter(c => c.instructorId === instructorId),

  create: (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>): Course => {
    const course: Course = {
      ...data, id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return insertRecord('courses', course);
  },

  update: (id: string, updates: Partial<Course>): Course | null =>
    updateRecord<Course>('courses', id, { ...updates, updatedAt: new Date().toISOString() }),

  delete: (id: string): boolean => {
    // Cascade delete related records
    const lessons = getTable<Lesson>('lessons').filter(l => l.courseId !== id);
    setTable('lessons', lessons);
    const enrollments = getTable<Enrollment>('enrollments').filter(e => e.courseId !== id);
    setTable('enrollments', enrollments);
    return deleteRecord('courses', id);
  },

  count: (): number => getTable<Course>('courses').length,

  categories: (): string[] => {
    const cats = getTable<Course>('courses').map(c => c.category);
    return [...new Set(cats)];
  },
};

// =============================================================================
// LESSON REPOSITORY
// =============================================================================
export const LessonRepo = {
  findByCourse: (courseId: string): Lesson[] =>
    getTable<Lesson>('lessons')
      .filter(l => l.courseId === courseId)
      .sort((a, b) => a.order - b.order),

  findById: (id: string): Lesson | undefined => findById<Lesson>('lessons', id),

  create: (data: Omit<Lesson, 'id' | 'createdAt'>): Lesson => {
    const lesson: Lesson = { ...data, id: uuidv4(), createdAt: new Date().toISOString() };
    // Update course lesson count
    const course = CourseRepo.findById(data.courseId);
    if (course) {
      CourseRepo.update(data.courseId, { totalLessons: course.totalLessons + 1 });
    }
    return insertRecord('lessons', lesson);
  },

  update: (id: string, updates: Partial<Lesson>): Lesson | null =>
    updateRecord<Lesson>('lessons', id, updates),

  delete: (id: string): boolean => {
    const lesson = findById<Lesson>('lessons', id);
    if (lesson) {
      const course = CourseRepo.findById(lesson.courseId);
      if (course) {
        CourseRepo.update(lesson.courseId, { totalLessons: Math.max(0, course.totalLessons - 1) });
      }
    }
    return deleteRecord('lessons', id);
  },
};

// =============================================================================
// ENROLLMENT REPOSITORY
// =============================================================================
export const EnrollmentRepo = {
  findAll: (): Enrollment[] => getTable<Enrollment>('enrollments'),

  findByUser: (userId: string): Enrollment[] =>
    getTable<Enrollment>('enrollments').filter(e => e.userId === userId),

  findByCourse: (courseId: string): Enrollment[] =>
    getTable<Enrollment>('enrollments').filter(e => e.courseId === courseId),

  findByUserAndCourse: (userId: string, courseId: string): Enrollment | undefined =>
    getTable<Enrollment>('enrollments').find(e => e.userId === userId && e.courseId === courseId),

  isEnrolled: (userId: string, courseId: string): boolean =>
    getTable<Enrollment>('enrollments').some(e => e.userId === userId && e.courseId === courseId),

  create: (data: Omit<Enrollment, 'id' | 'enrolledAt'>): Enrollment => {
    const enrollment: Enrollment = { ...data, id: uuidv4(), enrolledAt: new Date().toISOString() };
    return insertRecord('enrollments', enrollment);
  },

  update: (id: string, updates: Partial<Enrollment>): Enrollment | null =>
    updateRecord<Enrollment>('enrollments', id, updates),

  count: (): number => getTable<Enrollment>('enrollments').length,

  countByCourse: (courseId: string): number =>
    getTable<Enrollment>('enrollments').filter(e => e.courseId === courseId).length,
};

// =============================================================================
// LESSON PROGRESS REPOSITORY
// =============================================================================
export const ProgressRepo = {
  findByUser: (userId: string): LessonProgress[] =>
    getTable<LessonProgress>('lesson_progress').filter(p => p.userId === userId),

  findByUserAndCourse: (userId: string, courseId: string): LessonProgress[] =>
    getTable<LessonProgress>('lesson_progress').filter(p => p.userId === userId && p.courseId === courseId),

  isCompleted: (userId: string, lessonId: string): boolean =>
    getTable<LessonProgress>('lesson_progress').some(p => p.userId === userId && p.lessonId === lessonId && p.isCompleted),

  markComplete: (userId: string, courseId: string, lessonId: string): LessonProgress => {
    const existing = getTable<LessonProgress>('lesson_progress')
      .find(p => p.userId === userId && p.lessonId === lessonId);
    if (existing) {
      return updateRecord<LessonProgress>('lesson_progress', existing.id, { isCompleted: true, completedAt: new Date().toISOString() }) as LessonProgress;
    }
    const entry: LessonProgress = {
      id: uuidv4(), userId, courseId, lessonId,
      isCompleted: true, completedAt: new Date().toISOString(),
    };
    return insertRecord('lesson_progress', entry);
  },

  getProgressPercent: (userId: string, courseId: string): number => {
    const lessons = LessonRepo.findByCourse(courseId);
    if (!lessons.length) return 0;
    const completed = getTable<LessonProgress>('lesson_progress')
      .filter(p => p.userId === userId && p.courseId === courseId && p.isCompleted).length;
    return Math.round((completed / lessons.length) * 100);
  },
};

// =============================================================================
// LIVE SESSION REPOSITORY
// =============================================================================
export const LiveSessionRepo = {
  findAll: (): LiveSession[] =>
    getTable<LiveSession>('live_sessions').sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    ),

  findById: (id: string): LiveSession | undefined => findById<LiveSession>('live_sessions', id),

  findByCourse: (courseId: string): LiveSession[] =>
    getTable<LiveSession>('live_sessions').filter(s => s.courseId === courseId),

  findByInstructor: (instructorId: string): LiveSession[] =>
    getTable<LiveSession>('live_sessions').filter(s => s.instructorId === instructorId),

  findUpcoming: (): LiveSession[] =>
    getTable<LiveSession>('live_sessions').filter(
      s => s.status === 'scheduled' && new Date(s.scheduledAt) > new Date()
    ),

  create: (data: Omit<LiveSession, 'id' | 'createdAt'>): LiveSession => {
    const session: LiveSession = { ...data, id: uuidv4(), createdAt: new Date().toISOString() };
    return insertRecord('live_sessions', session);
  },

  update: (id: string, updates: Partial<LiveSession>): LiveSession | null =>
    updateRecord<LiveSession>('live_sessions', id, updates),

  delete: (id: string): boolean => deleteRecord('live_sessions', id),
};

// =============================================================================
// DISCUSSION REPOSITORY
// =============================================================================
export const DiscussionRepo = {
  findByCourse: (courseId: string): Discussion[] =>
    getTable<Discussion>('discussions')
      .filter(d => d.courseId === courseId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

  findThreads: (courseId: string): Discussion[] =>
    getTable<Discussion>('discussions')
      .filter(d => d.courseId === courseId && !d.parentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

  findReplies: (parentId: string): Discussion[] =>
    getTable<Discussion>('discussions')
      .filter(d => d.parentId === parentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),

  create: (data: Omit<Discussion, 'id' | 'createdAt' | 'updatedAt'>): Discussion => {
    const disc: Discussion = {
      ...data, id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return insertRecord('discussions', disc);
  },

  update: (id: string, updates: Partial<Discussion>): Discussion | null =>
    updateRecord<Discussion>('discussions', id, { ...updates, updatedAt: new Date().toISOString() }),

  delete: (id: string): boolean => {
    // Delete replies too
    const replies = getTable<Discussion>('discussions').filter(d => d.parentId === id);
    replies.forEach(r => deleteRecord('discussions', r.id));
    return deleteRecord('discussions', id);
  },
};

// =============================================================================
// NOTIFICATION REPOSITORY
// =============================================================================
export const NotificationRepo = {
  findByUser: (userId: string): Notification[] =>
    getTable<Notification>('notifications')
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

  unreadCount: (userId: string): number =>
    getTable<Notification>('notifications').filter(n => n.userId === userId && !n.isRead).length,

  create: (data: Omit<Notification, 'id' | 'createdAt'>): Notification => {
    const notif: Notification = { ...data, id: uuidv4(), createdAt: new Date().toISOString() };
    return insertRecord('notifications', notif);
  },

  markRead: (id: string): Notification | null =>
    updateRecord<Notification>('notifications', id, { isRead: true }),

  markAllRead: (userId: string): void => {
    const notifs = getTable<Notification>('notifications').map(n =>
      n.userId === userId ? { ...n, isRead: true } : n
    );
    setTable('notifications', notifs);
  },

  delete: (id: string): boolean => deleteRecord('notifications', id),
};

// =============================================================================
// PAYMENT REPOSITORY
// =============================================================================
export const PaymentRepo = {
  findAll: (): Payment[] => getTable<Payment>('payments'),

  findByUser: (userId: string): Payment[] =>
    getTable<Payment>('payments').filter(p => p.userId === userId),

  findByCourse: (courseId: string): Payment[] =>
    getTable<Payment>('payments').filter(p => p.courseId === courseId),

  totalRevenue: (): number =>
    getTable<Payment>('payments')
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0),

  revenueByInstructor: (instructorId: string): number => {
    const courses = CourseRepo.findByInstructor(instructorId).map(c => c.id);
    return getTable<Payment>('payments')
      .filter(p => p.status === 'completed' && courses.includes(p.courseId))
      .reduce((sum, p) => sum + p.amount, 0);
  },

  create: (data: Omit<Payment, 'id' | 'createdAt'>): Payment => {
    const payment: Payment = { ...data, id: uuidv4(), createdAt: new Date().toISOString() };
    return insertRecord('payments', payment);
  },

  update: (id: string, updates: Partial<Payment>): Payment | null =>
    updateRecord<Payment>('payments', id, updates),
};
