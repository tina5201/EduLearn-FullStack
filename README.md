# 🎓 EduLearn — Full-Stack Online Learning Platform
 
Final-year B.Tech academic project. Complete full-stack platform with React + TypeScript frontend, Node.js + Express backend, SQLite database, JWT authentication, role-based access control, AI chatbot, and mock payment gateway.
 
---
 
## 🚀 Quick Start
 
```bash
# Step 1 — Install backend dependencies
cd server
npm install
 
# Step 2 — Install frontend dependencies
cd ..
npm install
 
# Step 3 — Start backend (Terminal 1)
cd server
npm run dev
 
# Step 4 — Start frontend (Terminal 2)
npm run dev
```
 
Open → **http://localhost:5173**
 
> ⚠️ Always start backend first (port 5000), then frontend (port 5173)
 
---
 
## 👤 Login / Register
 
- Any user can register using their own email address and password.
- During registration, users can choose their role as either Student or Instructor.
- The Admin account cannot be created through registration. It is available only through the pre-seeded (seed data) account provided by the system.
### Demo Accounts (auto-created on first server start)
 
| Role       | Email                   | Password         |
|------------|-------------------------|------------------|
| Admin      | admin@edulearn.com      | Admin@123        |
| Instructor | sarah@edulearn.com      | Instructor@123   |
| Instructor | michael@edulearn.com    | Instructor@123   |
| Student    | alex@edulearn.com       | Student@123      |
| Student    | priya@edulearn.com      | Student@123      |
 
---
 
## ✅ Complete Feature List
 
| Feature | Details | Status |
|---------|---------|--------|
| User Registration | Any email + password, role selection | ✅ |
| User Login | JWT token based, session persists | ✅ |
| Password Hashing | bcrypt with 10 salt rounds | ✅ |
| JWT Authentication | Bearer token, 7 day expiry | ✅ |
| Role-Based Access | Admin / Instructor / Student | ✅ |
| Course Catalog | Filter by category, level, price, search | ✅ |
| Course CRUD | Create, edit, delete courses | ✅ |
| Lesson Management | Add/edit/delete lessons per course | ✅ |
| Video Player | YouTube, Vimeo, MP4, Google Drive, Loom | ✅ |
| Student Enrollment | Free enroll + paid via mock gateway | ✅ |
| Progress Tracking | Per lesson, per course percentage | ✅ |
| Live Virtual Classes | Schedule, join via Jitsi Meet links | ✅ |
| Discussion Forums | Threads + replies per course | ✅ |
| Notification System | In-app, unread count badge | ✅ |
| Mock Payment Gateway | Card / UPI / PayPal / Bank Transfer | ✅ |
| Payment History | Transaction records per student | ✅ |
| AI Chatbot | Claude-powered floating assistant | ✅ |
| Admin Dashboard | Stats, user management, course control | ✅ |
| Instructor Dashboard | Courses, lessons, live sessions | ✅ |
| Student Dashboard | Enrolled courses, progress, payments | ✅ |
| Responsive UI | Mobile + tablet + desktop | ✅ |
| Form Validation | All forms with error messages | ✅ |
| Loading States | Spinners on all async operations | ✅ |
| Toast Notifications | Success/error messages via react-hot-toast | ✅ |
| SQLite Database | 10 tables with relationships | ✅ |
| REST API | 25+ endpoints | ✅ |
 
---
 
## 🤖 AI Chatbot
 
EduLearn has a **Claude AI powered chatbot** visible on every page (bottom-right corner).
 
**Features:**
- Floating button with unread badge
- Minimize / maximize / close
- Quick suggestion buttons
- Full conversation history context
- Clear chat option
- Powered by Claude (claude-sonnet-4-6)
**What you can ask:**
- Course recommendations
- Coding doubts & debugging help
- Concept explanations (React, Python, ML, AWS, etc.)
- Study roadmaps
- Career guidance in tech
---
 
## 📹 Video Player
 
Paste any of these URL formats when adding a lesson — player auto-detects:
 
| Format | Example |
|--------|---------|
| YouTube watch | `https://www.youtube.com/watch?v=ABC123` |
| YouTube embed | `https://www.youtube.com/embed/ABC123` |
| YouTube short | `https://youtu.be/ABC123` |
| Vimeo | `https://vimeo.com/123456789` |
| Direct MP4 | `https://example.com/video.mp4` |
| Google Drive | `https://drive.google.com/file/d/ID/preview` |
| Loom | `https://www.loom.com/embed/abc123` |
 
> If no video URL is added → friendly placeholder shown instead of blank box
 
---
 
## 🎥 Live Sessions (Jitsi Meet)
 
Live sessions use **Jitsi Meet** links — free, open-source, no account needed.
 
- Links format: `https://meet.jit.si/EduLearn-SessionName`
- Click "Join Session" → opens directly in browser
- No Zoom account / Google account required
- Instructors can add their own Jitsi/Zoom/Google Meet links when scheduling
---
 
## 📁 Project Structure
 
```
EduLearn/
│
├── server/                          ← Node.js + Express Backend
│   ├── .env                         ← Environment variables
│   ├── package.json
│   ├── edulearn.db                  ← SQLite database (auto-created)
│   └── src/
│       ├── server.js                ← Express app entry point
│       ├── db/
│       │   ├── connection.js        ← SQLite singleton (sql.js)
│       │   ├── wrapper.js           ← better-sqlite3 compatible API
│       │   └── migrate.js           ← Schema + seed data (auto-runs)
│       ├── middleware/
│       │   ├── auth.js              ← JWT verify + requireRole()
│       │   └── errorHandler.js      ← Global error handler
│       └── routes/
│           ├── auth.js              ← Register, Login, Profile
│           ├── users.js             ← User CRUD (admin only)
│           ├── courses.js           ← Course + Lesson CRUD
│           ├── enrollments.js       ← Enroll, list enrollments
│           ├── progress.js          ← Lesson completion tracking
│           ├── liveSessions.js      ← Schedule / join live classes
│           ├── discussions.js       ← Forum threads + replies
│           ├── notifications.js     ← In-app notifications
│           ├── payments.js          ← Mock payment gateway
│           └── admin.js             ← Platform stats
│
├── src/                             ← React + TypeScript Frontend
│   ├── lib/
│   │   └── api.ts                   ← Centralized API client (JWT auto-attach)
│   ├── store/
│   │   └── authStore.ts             ← Zustand global auth state
│   ├── components/
│   │   ├── AIChatbot.tsx            ← Claude AI floating chatbot
│   │   ├── PaymentModal.tsx         ← Mock payment UI
│   │   ├── ProtectedRoute.tsx       ← Route guards by role
│   │   ├── layout/
│   │   │   ├── Navbar.tsx           ← Role-based top navigation
│   │   │   ├── Sidebar.tsx          ← Dashboard sidebar
│   │   │   └── DashboardLayout.tsx
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Input.tsx
│   │       └── Modal.tsx
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx        ← Clean login (no hardcoded credentials)
│   │   │   └── RegisterPage.tsx
│   │   ├── courses/
│   │   │   ├── CourseCatalogPage.tsx
│   │   │   ├── CourseDetailPage.tsx ← Video player + enrollment + progress
│   │   │   └── DiscussionPage.tsx   ← Forum threads per course
│   │   ├── admin/
│   │   │   ├── AdminDashboard.tsx   ← Stats, recent enrollments, top courses
│   │   │   ├── AdminUsersPage.tsx   ← User management (edit role, deactivate)
│   │   │   └── AdminCoursesPage.tsx ← Course oversight (publish/unpublish)
│   │   ├── instructor/
│   │   │   ├── InstructorDashboard.tsx
│   │   │   ├── InstructorCoursesPage.tsx    ← Full CRUD with lesson manager
│   │   │   └── InstructorLiveSessionsPage.tsx ← Schedule/edit/delete sessions
│   │   ├── student/
│   │   │   ├── StudentDashboard.tsx
│   │   │   ├── StudentMyCoursesPage.tsx
│   │   │   ├── StudentProgressPage.tsx
│   │   │   └── StudentPaymentsPage.tsx
│   │   ├── LiveSessionsPage.tsx     ← All live sessions (Jitsi Meet links)
│   │   ├── NotificationsPage.tsx    ← All notifications with mark-read
│   │   └── ProfilePage.tsx
│   ├── types/index.ts
│   ├── App.tsx                      ← Router + AIChatbot always mounted
│   └── main.tsx
│
├── tsconfig.json                    ← strict: true, noUnusedLocals: false
├── vite.config.ts                   ← /api proxy → localhost:5000
└── README.md
```
 
---
 
## 🗄️ Database Schema (SQLite — 10 Tables)
 
```
users            id, name, email, password(bcrypt), role, bio, is_active
categories       id, name
courses          id, title, description, instructor_id, category, level,
                 price, tags(JSON), total_lessons, duration, is_published
lessons          id, course_id, title, content, video_url, lesson_order, duration
enrollments      id, user_id, course_id, payment_id, status, enrolled_at
lesson_progress  id, user_id, course_id, lesson_id, is_completed, completed_at
live_sessions    id, course_id, instructor_id, title, scheduled_at,
                 duration, meeting_link, status
discussions      id, course_id, user_id, parent_id, title, content
notifications    id, user_id, type, title, message, is_read, link
payments         id, user_id, course_id, amount, currency, status,
                 method, transaction_id
```
 
---
 
## 🔌 REST API — All Endpoints
 
### Auth
```
POST   /api/auth/register           Create account (name, email, password, role)
POST   /api/auth/login              Login → returns JWT token
GET    /api/auth/profile            Get logged-in user info
PUT    /api/auth/profile            Update name / bio
POST   /api/auth/change-password    Change password (requires current password)
```
 
### Courses
```
GET    /api/courses                 List courses (filter: category, level, price, search)
GET    /api/courses/:id             Course detail + lesson list
GET    /api/courses/categories      All unique categories
POST   /api/courses                 Create course              [Instructor/Admin]
PUT    /api/courses/:id             Update course              [Instructor/Admin]
DELETE /api/courses/:id             Delete course              [Instructor/Admin]
GET    /api/courses/:id/lessons     Full lesson content        [Enrolled/Instructor]
POST   /api/courses/:id/lessons     Add lesson                 [Instructor/Admin]
PUT    /api/courses/:id/lessons/:l  Update lesson              [Instructor/Admin]
DELETE /api/courses/:id/lessons/:l  Delete lesson              [Instructor/Admin]
```
 
### Enrollments & Progress
```
POST   /api/enroll                              Enroll in course           [Student]
GET    /api/enrollments/my                      My enrolled courses
GET    /api/enrollments                         All enrollments            [Admin]
GET    /api/enrollments/course/:id              Students in a course       [Instructor]
GET    /api/progress/all                        My progress across courses
GET    /api/progress/:courseId                  Progress % for one course
POST   /api/progress/:courseId/complete/:lesId  Mark lesson complete
```
 
### Live Sessions
```
GET    /api/live-sessions            All sessions
GET    /api/live-sessions/upcoming   Upcoming sessions only
GET    /api/live-sessions/:id        Single session detail
POST   /api/live-sessions            Schedule new session       [Instructor]
PUT    /api/live-sessions/:id        Edit session               [Instructor]
DELETE /api/live-sessions/:id        Delete session             [Instructor]
POST   /api/live-sessions/:id/join   Get meeting link
```
 
### Discussions
```
GET    /api/discussions/:courseId                  All threads for a course
POST   /api/discussions/:courseId                  Create new thread
GET    /api/discussions/:cId/:tId/replies          Get replies to a thread
POST   /api/discussions/:cId/:tId/reply            Add reply
PUT    /api/discussions/post/:id                   Edit post      [Owner/Admin]
DELETE /api/discussions/post/:id                   Delete post    [Owner/Admin]
```
 
### Payments (Mock Gateway)
```
POST   /api/payments                Create payment + auto-enroll  [Student]
GET    /api/payments/history        My payment history
GET    /api/payments                All payments                  [Admin]
GET    /api/payments/stats          Revenue stats                 [Admin]
```
 
### Notifications
```
GET    /api/notifications            My notifications (with unread count)
PUT    /api/notifications/:id/read   Mark one as read
PUT    /api/notifications/read-all   Mark all as read
DELETE /api/notifications/:id        Delete notification
```
 
### Users & Admin
```
GET    /api/users                    All users                  [Admin]
GET    /api/users/:id                Single user
PUT    /api/users/:id                Update role / active status [Admin]
DELETE /api/users/:id                Delete user                [Admin]
GET    /api/admin/stats              Platform stats             [Admin]
GET    /api/admin/instructor-stats   Instructor earnings/stats  [Instructor]
```
 
---
 
## 🔐 Security Implementation
 
| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcryptjs, 10 salt rounds |
| Authentication | JWT (jsonwebtoken), 7-day expiry |
| Authorization | `requireRole()` middleware per route |
| SQL Injection | Parameterized queries only — no string concat |
| CORS | Only `http://localhost:5173` allowed |
| Input Validation | Required fields, email regex, min password length |
| Error Handling | Centralized middleware, no stack traces to client |
| Token Storage | localStorage (frontend), Bearer header (API) |
 
---
 
## ⚙️ Environment Variables (`server/.env`)
 
```env
PORT=5000
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
DB_PATH=./edulearn.db
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```
 
---
 
## 🏗️ Technology Stack
 
### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19 | UI framework |
| TypeScript | 5 | Type safety |
| Vite | 7 | Build tool + dev server |
| Tailwind CSS | 4 | Utility-first styling |
| React Router | 7 | Client-side routing |
| Zustand | 5 | Global state (auth) |
| react-hot-toast | 2 | Toast notifications |
| lucide-react | latest | Icon library |
| date-fns | 4 | Date formatting |
 
### Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js | 18+ | Runtime |
| Express | 4 | Web framework |
| sql.js | latest | SQLite (pure JS, no native build) |
| jsonwebtoken | 9 | JWT auth |
| bcryptjs | 2 | Password hashing |
| uuid | 9 | Unique ID generation |
| cors | 2 | Cross-origin requests |
| dotenv | 16 | Environment variables |
 
### AI & Integrations
| Service | Purpose |
|---------|---------|
| Claude API (claude-sonnet-4-6) | AI Chatbot |
| Jitsi Meet | Live class video conferencing |
| YouTube embed | Course video player |
 
---
 
## 🔄 How Data Flows
 
```
User Action (React)
      ↓
api.ts (fetch + JWT header)
      ↓
Express Route (/api/...)
      ↓
Auth Middleware (verify JWT)
      ↓
Role Middleware (check permission)
      ↓
SQLite Query (parameterized)
      ↓
JSON Response
      ↓
React State Update (Zustand / useState)
      ↓
UI Re-render
```
 
---
 
## 🗺️ Navbar Links by Role
 
| Role | Navigation Options |
|------|--------------------|
| **Guest** | Courses · Live Classes · Sign In · Get Started |
| **Student** | Courses · Live Classes · Dashboard · My Courses · Progress · Payments |
| **Instructor** | Browse · Dashboard · My Courses · Live Sessions · All Sessions |
| **Admin** | Dashboard · Users · Courses · Catalog · Live |
| **All logged in** | Notifications (badge) · Profile dropdown with quick links |
 
---
 
## 🔮 Future Scope
 
1. **Real Payment Gateway** — Razorpay / Stripe integration
2. **Video Upload** — Cloudinary / AWS S3 for lesson videos
3. **Live Chat** — Socket.io real-time chat during sessions
4. **PDF Certificates** — Auto-generate on course completion
5. **Quiz System** — MCQ quizzes with auto-grading
6. **Assignment Submission** — File upload for assignments
7. **Email Notifications** — Nodemailer for enrollment confirmations
8. **Mobile App** — React Native client
9. **AI Recommendations** — ML-based course suggestions
10. **Multi-language** — i18n support
---
 
## 📝 Changes Log (from original prototype)
 
| What Changed | Why |
|-------------|-----|
| Removed all localStorage mock data | Connected to real SQLite database |
| Added Express.js backend (server/) | Real REST API with 25+ endpoints |
| JWT authentication | Secure login replacing fake auth |
| Role-based routing | Admin/Instructor/Student dashboards |
| Video player component | YouTube/Vimeo/MP4 auto-detection |
| PaymentModal component | Mock payment before enrollment |
| AIChatbot component | Claude AI floating assistant |
| Jitsi Meet for live sessions | Free working video conference links |
| YouTube embed/ URLs | Reliable video embedding format |
| tsconfig noUnusedLocals: false | Removed false positive TS errors |
| baseUrl removed from tsconfig | Incompatible with bundler moduleResolution |
| Navbar role-based links | More options per role |
| Clean LoginPage | No hardcoded demo credentials shown |
 
---
 
*B.Tech Final Year Project — Computer Engineering (AI Specialization)*
*Ganpat University — UVPCE*
 
