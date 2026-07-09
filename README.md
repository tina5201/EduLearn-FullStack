# 🎓 EduLearn – Full-Stack Online Learning Platform

A comprehensive, production-ready online learning platform built for a final-year academic project. Features secure JWT authentication, role-based access control, SQLite database, and a complete REST API.

---

## 🚀 Demo Accounts

| Role       | Email                   | Password         |
|------------|-------------------------|------------------|
| Admin      | admin@edulearn.com      | Admin@123        |
| Instructor | sarah@edulearn.com      | Instructor@123   |
| Instructor | michael@edulearn.com    | Instructor@123   |
| Student    | alex@edulearn.com       | Student@123      |
| Student    | priya@edulearn.com      | Student@123      |

---

## ✅ Features Implemented

| Feature                       | Status |
|-------------------------------|--------|
| User Registration & Login     | ✅     |
| JWT Authentication            | ✅     |
| bcrypt Password Hashing       | ✅     |
| Role-Based Access Control     | ✅     |
| Course CRUD                   | ✅     |
| Lesson Management             | ✅     |
| Student Enrollment            | ✅     |
| Live Virtual Classes          | ✅     |
| Progress Tracking             | ✅     |
| Discussion Forums             | ✅     |
| Notification System           | ✅     |
| Mock Payment Gateway          | ✅     |
| SQLite Database               | ✅     |
| REST API (25+ endpoints)      | ✅     |
| Admin Dashboard               | ✅     |
| Instructor Dashboard          | ✅     |
| Student Dashboard             | ✅     |
| Responsive UI                 | ✅     |
| Error Handling + Loading UI   | ✅     |
| Form Validation               | ✅     |

---

## 📁 Folder Structure

```
EduLearn/
├── server/                   # Backend: Node.js + Express
│   ├── src/
│   │   ├── db/
│   │   │   ├── connection.js # SQLite connection (sql.js wrapper)
│   │   │   ├── wrapper.js    # better-sqlite3 compatible API layer
│   │   │   ├── migrate.js    # Schema creation + seed data
│   │   │   └── init.js       # Standalone DB init script
│   │   ├── middleware/
│   │   │   ├── auth.js       # JWT verify + requireRole()
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.js       # POST /api/auth/*
│   │   │   ├── users.js      # GET/PUT/DELETE /api/users
│   │   │   ├── courses.js    # CRUD /api/courses + lessons
│   │   │   ├── enrollments.js# POST /api/enroll, GET /api/enrollments/*
│   │   │   ├── progress.js   # GET/POST /api/progress/*
│   │   │   ├── liveSessions.js# CRUD /api/live-sessions
│   │   │   ├── discussions.js# CRUD /api/discussions/*
│   │   │   ├── notifications.js# GET/PUT /api/notifications
│   │   │   ├── payments.js   # POST/GET /api/payments
│   │   │   └── admin.js      # GET /api/admin/stats
│   │   └── server.js         # Express app entry point
│   ├── .env                  # Environment variables
│   └── package.json
│
├── src/                      # Frontend: React + TypeScript + Vite
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx    # Top nav with real notifications
│   │   │   ├── Sidebar.tsx   # Role-based sidebar
│   │   │   └── DashboardLayout.tsx
│   │   ├── ui/               # Reusable UI: Button, Card, Input, etc.
│   │   ├── ProtectedRoute.tsx
│   │   └── PaymentModal.tsx  # Mock payment gateway UI
│   ├── lib/
│   │   └── api.ts            # Centralized API client (fetch + JWT)
│   ├── store/
│   │   └── authStore.ts      # Zustand auth store (real API)
│   ├── pages/
│   │   ├── auth/             # Login, Register
│   │   ├── courses/          # Catalog, Detail, Discussion
│   │   ├── admin/            # Dashboard, Users, Courses
│   │   ├── instructor/       # Dashboard, Courses CRUD, Live Sessions
│   │   └── student/          # Dashboard, My Courses, Progress, Payments
│   ├── types/index.ts        # TypeScript interfaces
│   └── App.tsx               # Root router
│
├── vite.config.ts            # Vite config with /api proxy to :5000
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js 18+ 
- npm 9+

### Step 1 – Clone & Install

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies  
cd ..
npm install
```

### Step 2 – Configure Environment

The `server/.env` file is pre-configured:
```env
PORT=5000
JWT_SECRET=edulearn_jwt_secret_key_2024_academic_project
JWT_EXPIRES_IN=7d
DB_PATH=./edulearn.db
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

### Step 3 – Start the Backend

```bash
cd server
npm run dev
```

The server will automatically:
1. Initialize the SQLite database (`server/edulearn.db`)
2. Create all tables (schema)
3. Insert demo data (5 users, 5 courses, 28 lessons, etc.)

### Step 4 – Start the Frontend

```bash
# In a new terminal, from project root:
npm run dev
```

Visit: **http://localhost:5173**

---

## 🗄️ Database Schema

The SQLite database includes 10 tables:

| Table              | Description                             |
|--------------------|-----------------------------------------|
| `users`            | All users (admin/instructor/student)    |
| `categories`       | Course categories                       |
| `courses`          | Course catalog                          |
| `lessons`          | Course lessons/materials                |
| `enrollments`      | Student ↔ Course enrollments           |
| `lesson_progress`  | Per-lesson completion tracking          |
| `live_sessions`    | Scheduled live classes                  |
| `discussions`      | Forum threads and replies               |
| `notifications`    | In-app notification system              |
| `payments`         | Mock payment transaction records        |

---

## 🔌 API Documentation

### Auth Endpoints
| Method | Endpoint                      | Description           | Auth     |
|--------|-------------------------------|-----------------------|----------|
| POST   | `/api/auth/register`          | Create account        | Public   |
| POST   | `/api/auth/login`             | Login, get JWT        | Public   |
| GET    | `/api/auth/profile`           | Get current user      | Required |
| PUT    | `/api/auth/profile`           | Update profile        | Required |
| POST   | `/api/auth/change-password`   | Change password       | Required |

### Courses
| Method | Endpoint                           | Description          | Auth          |
|--------|------------------------------------|----------------------|---------------|
| GET    | `/api/courses`                     | List courses         | Optional      |
| GET    | `/api/courses/:id`                 | Course detail        | Optional      |
| POST   | `/api/courses`                     | Create course        | Instructor    |
| PUT    | `/api/courses/:id`                 | Update course        | Instructor    |
| DELETE | `/api/courses/:id`                 | Delete course        | Instructor    |
| GET    | `/api/courses/:id/lessons`         | Get lessons          | Enrolled      |
| POST   | `/api/courses/:id/lessons`         | Add lesson           | Instructor    |
| PUT    | `/api/courses/:id/lessons/:lid`    | Update lesson        | Instructor    |
| DELETE | `/api/courses/:id/lessons/:lid`    | Delete lesson        | Instructor    |

### Enrollments & Progress
| Method | Endpoint                              | Description            | Auth     |
|--------|---------------------------------------|------------------------|----------|
| POST   | `/api/enroll`                         | Enroll in course       | Student  |
| GET    | `/api/enrollments`                    | All enrollments        | Admin    |
| GET    | `/api/enrollments/my`                 | My enrollments         | Any      |
| GET    | `/api/enrollments/course/:id`         | Course enrollments     | Instructor|
| GET    | `/api/progress/all`                   | All course progress    | Any      |
| GET    | `/api/progress/:courseId`             | Course progress        | Any      |
| POST   | `/api/progress/:courseId/complete/:lessonId` | Mark lesson done | Any  |

### Live Sessions
| Method | Endpoint                      | Description              | Auth          |
|--------|-------------------------------|--------------------------|---------------|
| GET    | `/api/live-sessions`          | List sessions            | Optional      |
| GET    | `/api/live-sessions/upcoming` | Upcoming sessions        | Optional      |
| POST   | `/api/live-sessions`          | Schedule session         | Instructor    |
| PUT    | `/api/live-sessions/:id`      | Update session           | Instructor    |
| DELETE | `/api/live-sessions/:id`      | Delete session           | Instructor    |
| POST   | `/api/live-sessions/:id/join` | Get meeting link         | Any           |

### Discussions
| Method | Endpoint                                    | Description     | Auth  |
|--------|---------------------------------------------|-----------------|-------|
| GET    | `/api/discussions/:courseId`                | Get threads     | Any   |
| POST   | `/api/discussions/:courseId`                | Create thread   | Any   |
| GET    | `/api/discussions/:courseId/:threadId/replies` | Get replies  | Any   |
| POST   | `/api/discussions/:courseId/:threadId/reply`   | Add reply    | Any   |
| PUT    | `/api/discussions/post/:id`                 | Edit post       | Owner |
| DELETE | `/api/discussions/post/:id`                 | Delete post     | Owner |

### Payments
| Method | Endpoint              | Description             | Auth     |
|--------|-----------------------|-------------------------|----------|
| POST   | `/api/payments`       | Create payment + enroll | Student  |
| GET    | `/api/payments/history` | My payment history    | Any      |
| GET    | `/api/payments`       | All payments            | Admin    |
| GET    | `/api/payments/stats` | Revenue stats           | Admin    |

### Notifications
| Method | Endpoint                          | Description       | Auth  |
|--------|-----------------------------------|-------------------|-------|
| GET    | `/api/notifications`              | My notifications  | Any   |
| PUT    | `/api/notifications/:id/read`     | Mark one read     | Any   |
| PUT    | `/api/notifications/read-all`     | Mark all read     | Any   |
| DELETE | `/api/notifications/:id`          | Delete            | Any   |

---

## 🔐 Security Features

- **JWT Authentication** – All protected routes verify `Authorization: Bearer <token>`
- **bcrypt** – Passwords hashed with salt rounds = 10
- **Role Middleware** – `requireRole('admin')`, `requireRole('instructor','admin')`, etc.
- **Input Validation** – Required fields, email format, password length on all routes
- **SQL Injection Protection** – All queries use parameterised statements (no string concatenation)
- **CORS** – Configured to only allow the frontend origin
- **Error Handling** – Centralized Express error handler; errors never leak stack traces in production

---

## 🏗️ Technology Stack

### Frontend
- **React 19** + **TypeScript 5** + **Vite 7**
- **Tailwind CSS 4** – Utility-first styling
- **React Router 7** – Client-side routing
- **Zustand** – Global auth state
- **react-hot-toast** – Toast notifications
- **date-fns** – Date formatting
- **lucide-react** – Icon library

### Backend
- **Node.js 18+** + **Express 4**
- **sql.js** – Pure-JS SQLite (no native bindings required)
- **jsonwebtoken** – JWT signing & verification
- **bcryptjs** – Password hashing
- **uuid** – Unique ID generation
- **cors** – Cross-origin resource sharing
- **dotenv** – Environment variable management

### Database
- **SQLite** (via sql.js) – Embedded relational database
- 10 tables with foreign key relationships
- WAL mode enabled for performance
- Seeded with realistic demo data

---

## 📸 Screenshots Placeholder

> Add screenshots of your running application here:
> - Home page
> - Course catalog
> - Student dashboard with progress
> - Instructor course management
> - Admin dashboard
> - Payment modal
> - Discussion forum

---

## 🔮 Future Scope

1. **Video Upload** – Cloudinary/S3 integration for lesson video hosting
2. **Real Payment Gateway** – Razorpay/Stripe integration
3. **WebSocket Live Chat** – Socket.io based live chat during sessions
4. **Certificate Generation** – Auto-generate PDF certificates on course completion
5. **Quiz/Assignment System** – MCQ and file-upload assignment submission
6. **Email Notifications** – Nodemailer for enrollment confirmations
7. **Mobile App** – React Native mobile client
8. **AI Recommendations** – ML-based course recommendation engine

---

## 👨‍💻 Project Info

- **Type**: Final Year B.Tech Academic Project
- **Domain**: Online Education / EdTech
- **Architecture**: Full-Stack MVC with REST API
- **Team**: Individual / Group Project
