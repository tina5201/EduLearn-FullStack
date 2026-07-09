// =============================================================================
// DATABASE INIT – Creates schema and seeds demo data
// Run: node src/db/init.js
// =============================================================================
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.resolve(__dirname, '../../', process.env.DB_PATH || 'edulearn.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// =============================================================================
// SCHEMA
// =============================================================================
db.exec(`
  -- Users table: students, instructors, admins
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('admin','instructor','student')),
    bio         TEXT,
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Course categories
  CREATE TABLE IF NOT EXISTS categories (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE
  );

  -- Courses
  CREATE TABLE IF NOT EXISTS courses (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    description    TEXT NOT NULL DEFAULT '',
    instructor_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category       TEXT NOT NULL DEFAULT 'General',
    level          TEXT NOT NULL DEFAULT 'Beginner' CHECK(level IN ('Beginner','Intermediate','Advanced')),
    price          REAL NOT NULL DEFAULT 0,
    thumbnail      TEXT DEFAULT '',
    tags           TEXT NOT NULL DEFAULT '[]',
    is_published   INTEGER NOT NULL DEFAULT 1,
    total_lessons  INTEGER NOT NULL DEFAULT 0,
    duration       TEXT NOT NULL DEFAULT '',
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Lessons
  CREATE TABLE IF NOT EXISTS lessons (
    id           TEXT PRIMARY KEY,
    course_id    TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    content      TEXT NOT NULL DEFAULT '',
    video_url    TEXT DEFAULT '',
    material_url TEXT DEFAULT '',
    lesson_order INTEGER NOT NULL DEFAULT 0,
    duration     TEXT NOT NULL DEFAULT '',
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Enrollments: student <-> course
  CREATE TABLE IF NOT EXISTS enrollments (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id   TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    payment_id  TEXT,
    status      TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','cancelled')),
    enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, course_id)
  );

  -- Lesson progress tracking
  CREATE TABLE IF NOT EXISTS lesson_progress (
    id           TEXT PRIMARY KEY,
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id    TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id    TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    UNIQUE(user_id, lesson_id)
  );

  -- Live virtual class sessions
  CREATE TABLE IF NOT EXISTS live_sessions (
    id            TEXT PRIMARY KEY,
    course_id     TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    instructor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title         TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    scheduled_at  TEXT NOT NULL,
    duration      INTEGER NOT NULL DEFAULT 60,
    meeting_link  TEXT NOT NULL DEFAULT '',
    status        TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','live','completed','cancelled')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Discussions (threads & replies)
  CREATE TABLE IF NOT EXISTS discussions (
    id         TEXT PRIMARY KEY,
    course_id  TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id  TEXT REFERENCES discussions(id) ON DELETE CASCADE,
    title      TEXT,
    content    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Notifications
  CREATE TABLE IF NOT EXISTS notifications (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       TEXT NOT NULL DEFAULT 'system' CHECK(type IN ('course','assignment','session','payment','discussion','system')),
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0,
    link       TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Payments (mock gateway)
  CREATE TABLE IF NOT EXISTS payments (
    id             TEXT PRIMARY KEY,
    user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id      TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    amount         REAL NOT NULL,
    currency       TEXT NOT NULL DEFAULT 'USD',
    status         TEXT NOT NULL DEFAULT 'completed' CHECK(status IN ('pending','completed','failed','refunded')),
    method         TEXT NOT NULL DEFAULT 'card' CHECK(method IN ('card','paypal','bank','upi')),
    transaction_id TEXT UNIQUE,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

console.log('✅ Schema created');

// =============================================================================
// SEED DATA (idempotent)
// =============================================================================
const seedAll = db.transaction(() => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count.c > 0) { console.log('⚠️  Database already seeded – skipping'); return; }

  const hash = (p) => bcrypt.hashSync(p, 10);

  // ── Users ────────────────────────────────────────────────────────────────
  const adminId = uuidv4();
  const inst1Id = uuidv4();
  const inst2Id = uuidv4();
  const stu1Id  = uuidv4();
  const stu2Id  = uuidv4();

  const insertUser = db.prepare(
    'INSERT INTO users (id, name, email, password, role, bio) VALUES (?,?,?,?,?,?)'
  );
  insertUser.run(adminId, 'Admin User',         'admin@edulearn.com',   hash('Admin@123'),       'admin',      'Platform administrator');
  insertUser.run(inst1Id, 'Dr. Sarah Johnson',  'sarah@edulearn.com',   hash('Instructor@123'),  'instructor', 'Senior software engineer with 12 years of experience in web development.');
  insertUser.run(inst2Id, 'Prof. Michael Chen', 'michael@edulearn.com', hash('Instructor@123'),  'instructor', 'Data scientist and ML researcher at a leading tech university.');
  insertUser.run(stu1Id,  'Alex Martinez',      'alex@edulearn.com',    hash('Student@123'),     'student',    'Passionate learner interested in web development and AI.');
  insertUser.run(stu2Id,  'Priya Sharma',       'priya@edulearn.com',   hash('Student@123'),     'student',    'UI/UX enthusiast from Ahmedabad.');

  // ── Categories ────────────────────────────────────────────────────────────
  ['Web Development','Data Science','Cloud Computing','Design','Mobile Development','DevOps','Cybersecurity','Business']
    .forEach(n => db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(n));

  // ── Courses ───────────────────────────────────────────────────────────────
  const c1Id = uuidv4(), c2Id = uuidv4(), c3Id = uuidv4(), c4Id = uuidv4(), c5Id = uuidv4();

  const insertCourse = db.prepare(`
    INSERT INTO courses (id, title, description, instructor_id, category, level, price, tags, total_lessons, duration)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `);
  insertCourse.run(c1Id, 'Full-Stack Web Development Bootcamp',
    'Master HTML, CSS, JavaScript, React, Node.js and more. Build real-world projects from scratch in this comprehensive bootcamp.',
    inst1Id, 'Web Development', 'Beginner', 99.99, JSON.stringify(['HTML','CSS','JavaScript','React','Node.js']), 8, '42h 15m');
  insertCourse.run(c2Id, 'Machine Learning & AI Fundamentals',
    'Explore machine learning algorithms, neural networks, and practical AI applications using Python and TensorFlow.',
    inst2Id, 'Data Science', 'Intermediate', 129.99, JSON.stringify(['Python','TensorFlow','ML','AI','Deep Learning']), 6, '38h 00m');
  insertCourse.run(c3Id, 'React & TypeScript Mastery',
    'Deep dive into React with TypeScript. Learn hooks, context, state management, and advanced patterns for enterprise apps.',
    inst1Id, 'Web Development', 'Advanced', 0, JSON.stringify(['React','TypeScript','Hooks','Redux','Testing']), 5, '28h 45m');
  insertCourse.run(c4Id, 'Cloud Architecture with AWS',
    'Design and deploy scalable cloud solutions using AWS services including EC2, S3, Lambda, RDS, and more.',
    inst2Id, 'Cloud Computing', 'Advanced', 149.99, JSON.stringify(['AWS','Cloud','DevOps','Docker','Kubernetes']), 7, '35h 20m');
  insertCourse.run(c5Id, 'UI/UX Design Principles',
    'Learn design thinking, wireframing, prototyping, and user research to create beautiful and functional interfaces.',
    inst1Id, 'Design', 'Beginner', 59.99, JSON.stringify(['Figma','UX','UI','Prototyping','Design Systems']), 6, '22h 10m');

  // ── Lessons (Course 1) ─────────────────────────────────────────────────
  const insertLesson = db.prepare(`
    INSERT INTO lessons (id, course_id, title, content, lesson_order, duration)
    VALUES (?,?,?,?,?,?)
  `);
  const c1Lessons = [
    ['Introduction to HTML5',           'Learn the fundamentals of HTML5 including semantic elements, forms, and accessibility best practices.', 1, '45m'],
    ['CSS3 & Flexbox Layout',           'Master CSS3 with modern layout techniques including Flexbox, Grid, and responsive design patterns.',   2, '60m'],
    ['JavaScript ES6+ Features',        'Deep dive into modern JavaScript with arrow functions, destructuring, async/await, and modules.',        3, '90m'],
    ['React Fundamentals',              'Introduction to React components, JSX, props, state, and the component lifecycle.',                      4, '75m'],
    ['React Hooks Deep Dive',           'Explore useState, useEffect, useContext, useReducer, and custom hooks for managing state.',               5, '80m'],
    ['Node.js & Express API',           'Build RESTful APIs with Node.js and Express including middleware, routing, and error handling.',         6, '90m'],
    ['Database Integration with SQLite','Connect your Express app to SQLite, design schemas, and perform CRUD operations.',                       7, '70m'],
    ['Deployment & DevOps Basics',      'Deploy your full-stack app using Docker, Nginx, and cloud hosting platforms.',                           8, '60m'],
  ];
  const c1LessonIds = c1Lessons.map(() => uuidv4());
  c1Lessons.forEach(([title, content, order, dur], i) =>
    insertLesson.run(c1LessonIds[i], c1Id, title, content, order, dur)
  );

  // Course 2 lessons
  const c2Lessons = [
    ['Python for Data Science',       'Master NumPy, Pandas, and Matplotlib for data manipulation and visualization.',       1, '60m'],
    ['Supervised Learning Algorithms','Understand linear regression, logistic regression, decision trees, and SVMs.',         2, '90m'],
    ['Neural Networks & Deep Learning','Build neural networks from scratch and implement them with TensorFlow/Keras.',        3, '120m'],
    ['Natural Language Processing',   'Text processing, sentiment analysis, and transformer models for NLP tasks.',           4, '90m'],
    ['Computer Vision with CNNs',     'Image classification, object detection, and transfer learning with CNN architectures.',5, '100m'],
    ['ML Model Deployment',           'Deploy machine learning models as REST APIs using Flask and Docker.',                  6, '80m'],
  ];
  const c2LessonIds = c2Lessons.map(() => uuidv4());
  c2Lessons.forEach(([title, content, order, dur], i) =>
    insertLesson.run(c2LessonIds[i], c2Id, title, content, order, dur)
  );

  // Course 3 lessons
  const c3Lessons = [
    ['TypeScript Fundamentals',       'Types, interfaces, generics, decorators, and advanced TypeScript patterns.',           1, '70m'],
    ['Advanced React Patterns',       'HOCs, render props, compound components, and performance optimisation.',                2, '85m'],
    ['State Management with Zustand', 'Global state management with Zustand, Redux Toolkit, and React Query.',               3, '75m'],
    ['Testing React Applications',    'Unit tests, integration tests, and E2E testing with Jest, RTL, and Playwright.',       4, '90m'],
    ['Performance Optimization',      'Code splitting, lazy loading, memoization, and web vitals optimization.',              5, '65m'],
  ];
  const c3LessonIds = c3Lessons.map(() => uuidv4());
  c3Lessons.forEach(([title, content, order, dur], i) =>
    insertLesson.run(c3LessonIds[i], c3Id, title, content, order, dur)
  );

  // Course 4 lessons
  const c4Lessons = [
    ['AWS Core Services',      'EC2, S3, VPC, IAM, and Route53 fundamentals for cloud architects.',                     1, '80m'],
    ['Serverless with Lambda', 'Build serverless applications with AWS Lambda, API Gateway, and DynamoDB.',              2, '90m'],
    ['Containerization',       'Container basics, Docker Compose, and ECR for container registry.',                      3, '75m'],
    ['Kubernetes',             'Deploy and manage containerized workloads with EKS and Kubernetes.',                     4, '100m'],
    ['CI/CD Pipelines',        'Automate deployments with CodePipeline, CodeBuild, and GitHub Actions.',                5, '70m'],
    ['Monitoring',             'CloudWatch, X-Ray, and third-party APM tools for production monitoring.',                6, '60m'],
    ['Cloud Security',         'IAM policies, KMS, WAF, Shield, and security compliance frameworks.',                    7, '80m'],
  ];
  const c4LessonIds = c4Lessons.map(() => uuidv4());
  c4Lessons.forEach(([title, content, order, dur], i) =>
    insertLesson.run(c4LessonIds[i], c4Id, title, content, order, dur)
  );

  // Course 5 lessons
  const c5Lessons = [
    ['Design Thinking',        'Empathize, define, ideate, prototype, and test – the human-centered design approach.', 1, '50m'],
    ['Wireframing',            'Low-fi to hi-fi prototypes using Figma with interactive components and flows.',         2, '70m'],
    ['Typography & Color',     'Font pairing, color psychology, contrast ratios, and accessibility guidelines.',        3, '55m'],
    ['Design Systems',         'Build scalable design systems with atomic design, tokens, and documentation.',          4, '80m'],
    ['User Research',          'Research methods, usability testing, A/B testing, and metrics analysis.',               5, '65m'],
    ['Portfolio Development',  'Build a standout design portfolio and ace UX interviews at top companies.',             6, '45m'],
  ];
  c5Lessons.forEach(([title, content, order, dur]) =>
    insertLesson.run(uuidv4(), c5Id, title, content, order, dur)
  );

  // ── Enrollments ────────────────────────────────────────────────────────────
  const enrInsert = db.prepare('INSERT OR IGNORE INTO enrollments (id, user_id, course_id, payment_id, status) VALUES (?,?,?,?,?)');
  const pay1Id = uuidv4(), pay2Id = uuidv4();
  const enr1Id = uuidv4(), enr2Id = uuidv4(), enr3Id = uuidv4();
  enrInsert.run(enr1Id, stu1Id, c1Id, pay1Id, 'active');
  enrInsert.run(enr2Id, stu1Id, c3Id, null, 'active');
  enrInsert.run(enr3Id, stu1Id, c2Id, pay2Id, 'active');

  // ── Lesson Progress ─────────────────────────────────────────────────────────
  const progressInsert = db.prepare('INSERT OR IGNORE INTO lesson_progress (id, user_id, course_id, lesson_id, is_completed, completed_at) VALUES (?,?,?,?,1,datetime(\'now\'))');
  c1LessonIds.slice(0, 5).forEach(lid => progressInsert.run(uuidv4(), stu1Id, c1Id, lid));
  c3LessonIds.slice(0, 2).forEach(lid => progressInsert.run(uuidv4(), stu1Id, c3Id, lid));

  // ── Live Sessions ────────────────────────────────────────────────────────────
  const sessionInsert = db.prepare(`
    INSERT INTO live_sessions (id, course_id, instructor_id, title, description, scheduled_at, duration, meeting_link, status)
    VALUES (?,?,?,?,?,?,?,?,?)
  `);
  sessionInsert.run(uuidv4(), c1Id, inst1Id, 'React Hooks Q&A Session',
    'Live Q&A covering common pitfalls and best practices with React hooks.',
    new Date(Date.now() + 2 * 86400000).toISOString(), 60, 'https://meet.google.com/abc-defg-hij', 'scheduled');
  sessionInsert.run(uuidv4(), c2Id, inst2Id, 'Neural Networks Workshop',
    'Hands-on workshop building a simple neural network from scratch.',
    new Date(Date.now() + 5 * 86400000).toISOString(), 90, 'https://zoom.us/j/123456789', 'scheduled');
  sessionInsert.run(uuidv4(), c1Id, inst1Id, 'Node.js API Building Session',
    'Build a complete REST API with Express and SQLite in real-time.',
    new Date(Date.now() - 3 * 86400000).toISOString(), 75, 'https://meet.google.com/xyz-uvwx-yz', 'completed');
  sessionInsert.run(uuidv4(), c3Id, inst1Id, 'TypeScript Advanced Types',
    'Deep dive into conditional types, mapped types, and template literals.',
    new Date(Date.now() + 8 * 86400000).toISOString(), 60, 'https://meet.google.com/def-ghij-kl', 'scheduled');

  // ── Discussions ─────────────────────────────────────────────────────────────
  const disc1Id = uuidv4(), disc2Id = uuidv4();
  db.prepare('INSERT INTO discussions (id, course_id, user_id, title, content) VALUES (?,?,?,?,?)')
    .run(disc1Id, c1Id, stu1Id, 'Question about React useEffect cleanup',
      "Hi! I'm confused about when to return a cleanup function from useEffect. Can someone explain the use cases?");
  db.prepare('INSERT INTO discussions (id, course_id, user_id, parent_id, content) VALUES (?,?,?,?,?)')
    .run(uuidv4(), c1Id, inst1Id, disc1Id,
      'Great question! You return a cleanup function when you need to cancel subscriptions, clear timers, or unsubscribe from events when the component unmounts or before the next effect runs.');
  db.prepare('INSERT INTO discussions (id, course_id, user_id, title, content) VALUES (?,?,?,?,?)')
    .run(disc2Id, c2Id, stu1Id, 'Difference between supervised and unsupervised learning',
      'Can someone explain the key differences between supervised and unsupervised learning with practical examples?');
  db.prepare('INSERT INTO discussions (id, course_id, user_id, parent_id, content) VALUES (?,?,?,?,?)')
    .run(uuidv4(), c2Id, inst2Id, disc2Id,
      'Supervised learning uses labeled data (classification, regression). Unsupervised learning finds patterns in unlabeled data (clustering). Think: learning with a teacher vs. self-discovery!');

  // ── Payments ──────────────────────────────────────────────────────────────────
  const payInsert = db.prepare('INSERT INTO payments (id, user_id, course_id, amount, currency, status, method, transaction_id) VALUES (?,?,?,?,?,?,?,?)');
  payInsert.run(pay1Id, stu1Id, c1Id, 99.99,  'USD', 'completed', 'card',   'txn_' + uuidv4().replace(/-/g,'').slice(0,12));
  payInsert.run(pay2Id, stu1Id, c2Id, 129.99, 'USD', 'completed', 'paypal', 'txn_' + uuidv4().replace(/-/g,'').slice(0,12));

  // ── Notifications ──────────────────────────────────────────────────────────────
  const notifInsert = db.prepare('INSERT INTO notifications (id, user_id, type, title, message, is_read, link) VALUES (?,?,?,?,?,?,?)');
  notifInsert.run(uuidv4(), stu1Id, 'session', 'Upcoming Live Session', 'React Hooks Q&A Session starts in 2 days. Click to join.', 0, '/live-sessions');
  notifInsert.run(uuidv4(), stu1Id, 'course',  'New Course Available',  'UI/UX Design Principles is now available. Enroll today!',  0, '/courses');
  notifInsert.run(uuidv4(), stu1Id, 'payment', 'Payment Successful',    'Your enrollment in Machine Learning & AI Fundamentals is confirmed.', 1, '/student/payments');
  notifInsert.run(uuidv4(), stu1Id, 'discussion', 'New Reply in Discussion', 'Dr. Sarah Johnson replied to your question about React useEffect.', 1, `/courses/${c1Id}/discuss`);
  notifInsert.run(uuidv4(), stu1Id, 'system',  'Welcome to EduLearn! 🎉', 'Hi Alex, your account has been created. Start exploring our courses!', 1, '/courses');

  console.log('✅ Seed data inserted');
  console.log('');
  console.log('Demo Accounts:');
  console.log('  Admin:      admin@edulearn.com    / Admin@123');
  console.log('  Instructor: sarah@edulearn.com    / Instructor@123');
  console.log('  Instructor: michael@edulearn.com  / Instructor@123');
  console.log('  Student:    alex@edulearn.com     / Student@123');
  console.log('  Student:    priya@edulearn.com    / Student@123');
});

seedAll();
db.close();
console.log('🎓 EduLearn database ready:', DB_PATH);
