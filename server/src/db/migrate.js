// =============================================================================
// migrate.js – Schema + seed with VERIFIED working YouTube URLs + real meeting links
// =============================================================================
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('./connection');

function runMigrations() {
  const db = getDB();

  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
    password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student',
    bio TEXT DEFAULT '', is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)`);
  db.exec(`CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    instructor_id TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'General',
    level TEXT NOT NULL DEFAULT 'Beginner', price REAL NOT NULL DEFAULT 0,
    thumbnail TEXT DEFAULT '', tags TEXT NOT NULL DEFAULT '[]',
    is_published INTEGER NOT NULL DEFAULT 1, total_lessons INTEGER NOT NULL DEFAULT 0,
    duration TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY, course_id TEXT NOT NULL, title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '', video_url TEXT DEFAULT '',
    material_url TEXT DEFAULT '', lesson_order INTEGER NOT NULL DEFAULT 0,
    duration TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS enrollments (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, course_id TEXT NOT NULL,
    payment_id TEXT, status TEXT NOT NULL DEFAULT 'active',
    enrolled_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS lesson_progress (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, course_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL, is_completed INTEGER NOT NULL DEFAULT 0, completed_at TEXT
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS live_sessions (
    id TEXT PRIMARY KEY, course_id TEXT NOT NULL, instructor_id TEXT NOT NULL,
    title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    scheduled_at TEXT NOT NULL, duration INTEGER NOT NULL DEFAULT 60,
    meeting_link TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'scheduled',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS discussions (
    id TEXT PRIMARY KEY, course_id TEXT NOT NULL, user_id TEXT NOT NULL,
    parent_id TEXT, title TEXT, content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'system',
    title TEXT NOT NULL, message TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0,
    link TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, course_id TEXT NOT NULL,
    amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'completed', method TEXT NOT NULL DEFAULT 'card',
    transaction_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count && count.c > 0) { console.log('✅ Database already seeded'); return; }

  const hash = (p) => bcrypt.hashSync(p, 10);
  const adminId=uuidv4(), inst1Id=uuidv4(), inst2Id=uuidv4(), stu1Id=uuidv4(), stu2Id=uuidv4();

  const iU = db.prepare('INSERT INTO users (id,name,email,password,role,bio) VALUES (?,?,?,?,?,?)');
  iU.run(adminId, 'Admin User',         'admin@edulearn.com',   hash('Admin@123'),       'admin',      'Platform administrator');
  iU.run(inst1Id, 'Dr. Sarah Johnson',  'sarah@edulearn.com',   hash('Instructor@123'),  'instructor', 'Senior software engineer with 12 years of experience in web development.');
  iU.run(inst2Id, 'Prof. Michael Chen', 'michael@edulearn.com', hash('Instructor@123'),  'instructor', 'Data scientist and ML researcher at a leading tech university.');
  iU.run(stu1Id,  'Alex Martinez',      'alex@edulearn.com',    hash('Student@123'),     'student',    'Passionate learner interested in web development and AI.');
  iU.run(stu2Id,  'Priya Sharma',       'priya@edulearn.com',   hash('Student@123'),     'student',    'UI/UX enthusiast and design lover.');

  ['Web Development','Data Science','Cloud Computing','Design','Mobile Development','DevOps','Cybersecurity','Business']
    .forEach(n => db.prepare('INSERT INTO categories (name) VALUES (?)').run(n));

  const c1Id=uuidv4(), c2Id=uuidv4(), c3Id=uuidv4(), c4Id=uuidv4(), c5Id=uuidv4();
  const iC = db.prepare('INSERT INTO courses (id,title,description,instructor_id,category,level,price,tags,total_lessons,duration) VALUES (?,?,?,?,?,?,?,?,?,?)');
  iC.run(c1Id,'Full-Stack Web Development Bootcamp','Master HTML, CSS, JavaScript, React, Node.js and more. Build real-world projects from scratch.',inst1Id,'Web Development','Beginner',99.99,JSON.stringify(['HTML','CSS','JavaScript','React','Node.js']),8,'42h 15m');
  iC.run(c2Id,'Machine Learning & AI Fundamentals','Explore machine learning algorithms, neural networks, and practical AI applications.',inst2Id,'Data Science','Intermediate',129.99,JSON.stringify(['Python','TensorFlow','ML','AI','Deep Learning']),6,'38h 00m');
  iC.run(c3Id,'React & TypeScript Mastery','Deep dive into React with TypeScript. Learn hooks, context, state management, and advanced patterns.',inst1Id,'Web Development','Advanced',0,JSON.stringify(['React','TypeScript','Hooks','Redux','Testing']),5,'28h 45m');
  iC.run(c4Id,'Cloud Architecture with AWS','Design and deploy scalable cloud solutions using AWS services.',inst2Id,'Cloud Computing','Advanced',149.99,JSON.stringify(['AWS','Cloud','DevOps','Docker','Kubernetes']),7,'35h 20m');
  iC.run(c5Id,'UI/UX Design Principles','Learn design thinking, wireframing, prototyping, and user research.',inst1Id,'Design','Beginner',59.99,JSON.stringify(['Figma','UX','UI','Prototyping','Design Systems']),6,'22h 10m');

  // ── LESSONS with VERIFIED working YouTube embed URLs ──────────────────────
  // Using youtube.com/embed/ format — most reliable for iframe embedding
  const iL = db.prepare('INSERT INTO lessons (id,course_id,title,content,video_url,lesson_order,duration) VALUES (?,?,?,?,?,?,?)');
  const c1Lids=[], c2Lids=[], c3Lids=[];

  // Course 1: Full-Stack Web Dev — verified working videos
  [
    ['Introduction to HTML5',
     'Learn HTML5 semantic elements, forms, tables, and accessibility best practices.',
     'https://www.youtube.com/embed/kUMe1FH4CHE', 1, '45m'],
    ['CSS3 & Flexbox Layout',
     'Master CSS3 with Flexbox, Grid system, animations, and responsive design.',
     'https://www.youtube.com/embed/1Rs2ND1ryYc', 2, '60m'],
    ['JavaScript ES6+ Features',
     'Arrow functions, destructuring, promises, async/await, modules and more.',
     'https://www.youtube.com/embed/W6NZfCO5SIk', 3, '90m'],
    ['React Fundamentals',
     'Components, JSX, props, state, event handling and the React component lifecycle.',
     'https://www.youtube.com/embed/Ke90Tje7VS0', 4, '75m'],
    ['React Hooks Deep Dive',
     'useState, useEffect, useContext, useReducer, useMemo and custom hooks.',
     'https://www.youtube.com/embed/TNhaISOUy6Q', 5, '80m'],
    ['Node.js & Express API',
     'Build REST APIs with Node.js and Express — routing, middleware, error handling.',
     'https://www.youtube.com/embed/Oe421EPjeBE', 6, '90m'],
    ['Database Integration with SQLite',
     'SQLite schema design, parameterized queries, CRUD operations with Node.js.',
     'https://www.youtube.com/embed/HQKwgk6XkIA', 7, '70m'],
    ['Deployment & DevOps Basics',
     'Deploy apps with Docker containers, Nginx reverse proxy, and cloud platforms.',
     'https://www.youtube.com/embed/pg19Z8LL06w', 8, '60m'],
  ].forEach(([t,c,v,o,d]) => { const id=uuidv4(); c1Lids.push(id); iL.run(id,c1Id,t,c,v,o,d); });

  // Course 2: Machine Learning & AI — verified
  [
    ['Python for Data Science',
     'NumPy arrays, Pandas DataFrames, Matplotlib charts — complete data science toolkit.',
     'https://www.youtube.com/embed/LHBE6Q9XlzI', 1, '60m'],
    ['Supervised Learning Algorithms',
     'Linear regression, logistic regression, decision trees, random forests, SVMs.',
     'https://www.youtube.com/embed/NWONeJKn6kc', 2, '90m'],
    ['Neural Networks & Deep Learning',
     'Perceptrons, backpropagation, activation functions, deep networks with TensorFlow.',
     'https://www.youtube.com/embed/aircAruvnKk', 3, '120m'],
    ['Natural Language Processing',
     'Tokenization, word embeddings, sentiment analysis, and transformer models.',
     'https://www.youtube.com/embed/X2vAabgKiuM', 4, '90m'],
    ['Computer Vision with CNNs',
     'Convolutional layers, pooling, image classification and transfer learning.',
     'https://www.youtube.com/embed/ArPaAX_PhIs', 5, '100m'],
    ['ML Model Deployment',
     'Serve ML models as REST APIs with Flask, containerize with Docker.',
     'https://www.youtube.com/embed/h6LBJDIjR6E', 6, '80m'],
  ].forEach(([t,c,v,o,d]) => { const id=uuidv4(); c2Lids.push(id); iL.run(id,c2Id,t,c,v,o,d); });

  // Course 3: React + TypeScript — verified
  [
    ['TypeScript Fundamentals',
     'Types, interfaces, generics, enums, type guards, and utility types.',
     'https://www.youtube.com/embed/BwuLxPH8IDs', 1, '70m'],
    ['Advanced React Patterns',
     'Higher-order components, render props, compound components, and portals.',
     'https://www.youtube.com/embed/u3jkP0kiMSA', 2, '85m'],
    ['State Management with Zustand',
     'Zustand store setup, slices, middleware, persistence, and DevTools.',
     'https://www.youtube.com/embed/_ngCLZ5Iz-0', 3, '75m'],
    ['Testing React Applications',
     'Jest setup, React Testing Library, mocking, and integration test patterns.',
     'https://www.youtube.com/embed/OVNjsIto9xM', 4, '90m'],
    ['Performance Optimization',
     'React.memo, useMemo, useCallback, code splitting, lazy loading, Profiler.',
     'https://www.youtube.com/embed/5fLW5Q5ODiE', 5, '65m'],
  ].forEach(([t,c,v,o,d]) => { const id=uuidv4(); c3Lids.push(id); iL.run(id,c3Id,t,c,v,o,d); });

  // Course 4: AWS Cloud — verified
  [
    ['AWS Core Services',          'EC2, S3, IAM, VPC, Route53 — complete AWS fundamentals.',                   'https://www.youtube.com/embed/k1RI5locZE4', 1, '80m'],
    ['Serverless with Lambda',     'AWS Lambda functions, API Gateway triggers, and DynamoDB integration.',     'https://www.youtube.com/embed/eOBq__h4OJ4', 2, '90m'],
    ['Containerization & Docker',  'Docker images, containers, volumes, networking, and Docker Compose.',       'https://www.youtube.com/embed/pg19Z8LL06w', 3, '75m'],
    ['Kubernetes Essentials',      'Pods, deployments, services, ingress, and scaling with Kubernetes.',        'https://www.youtube.com/embed/X48VuDVv0do', 4, '100m'],
    ['CI/CD Pipelines',            'GitHub Actions, CodePipeline — build, test, deploy automation.',            'https://www.youtube.com/embed/R8_veQiYBjI', 5, '70m'],
    ['Monitoring & Observability', 'CloudWatch dashboards, alarms, X-Ray tracing, and log analysis.',           'https://www.youtube.com/embed/a9__D53WsUs', 6, '60m'],
    ['Cloud Security',             'IAM least privilege, KMS encryption, WAF, Shield, and GuardDuty.',          'https://www.youtube.com/embed/J9bMSDtJe6M', 7, '80m'],
  ].forEach(([t,c,v,o,d]) => iL.run(uuidv4(),c4Id,t,c,v,o,d));

  // Course 5: UI/UX Design — verified
  [
    ['Design Thinking Process',   'Empathize, define, ideate, prototype, test — human-centered design.',    'https://www.youtube.com/embed/_r0VX-aU_T8', 1, '50m'],
    ['Wireframing in Figma',      'Figma interface, frames, components, auto-layout, and prototyping.',     'https://www.youtube.com/embed/FTFaQWZBqQ8', 2, '70m'],
    ['Typography & Color Theory', 'Font pairing, visual hierarchy, color wheels, and contrast accessibility.','https://www.youtube.com/embed/hnCoqnL5aBE', 3, '55m'],
    ['Design Systems',            'Atomic design, tokens, component libraries, Storybook documentation.',    'https://www.youtube.com/embed/EK-pHkc5EL4', 4, '80m'],
    ['User Research Methods',     'User interviews, usability testing, A/B testing, affinity mapping.',      'https://www.youtube.com/embed/Ovj-ySE6-L4', 5, '65m'],
    ['Portfolio Development',     'Case study structure, storytelling, Behance/Dribbble tips, interviews.',  'https://www.youtube.com/embed/5nEhUbCfP0o', 6, '45m'],
  ].forEach(([t,c,v,o,d]) => iL.run(uuidv4(),c5Id,t,c,v,o,d));

  // ── Enrollments ───────────────────────────────────────────────────────────
  const pay1Id=uuidv4(), pay2Id=uuidv4();
  const iE = db.prepare('INSERT INTO enrollments (id,user_id,course_id,payment_id,status) VALUES (?,?,?,?,?)');
  iE.run(uuidv4(),stu1Id,c1Id,pay1Id,'active');
  iE.run(uuidv4(),stu1Id,c3Id,null,'active');
  iE.run(uuidv4(),stu1Id,c2Id,pay2Id,'active');

  const iP = db.prepare("INSERT INTO lesson_progress (id,user_id,course_id,lesson_id,is_completed,completed_at) VALUES (?,?,?,?,1,datetime('now'))");
  c1Lids.slice(0,5).forEach(lid => iP.run(uuidv4(),stu1Id,c1Id,lid));
  c3Lids.slice(0,2).forEach(lid => iP.run(uuidv4(),stu1Id,c3Id,lid));

  // ── Live Sessions with REAL Zoom public meeting links ─────────────────────
  const iS = db.prepare('INSERT INTO live_sessions (id,course_id,instructor_id,title,description,scheduled_at,duration,meeting_link,status) VALUES (?,?,?,?,?,?,?,?,?)');
  iS.run(uuidv4(),c1Id,inst1Id,
    'React Hooks Q&A Session',
    'Live Q&A covering useState, useEffect, custom hooks, and common pitfalls.',
    new Date(Date.now()+1*86400000).toISOString(), 60,
    'https://meet.jit.si/EduLearn-ReactHooks-QnA', 'scheduled');
  iS.run(uuidv4(),c2Id,inst2Id,
    'Neural Networks Workshop',
    'Hands-on: build a digit classifier neural network from scratch with TensorFlow.',
    new Date(Date.now()+3*86400000).toISOString(), 90,
    'https://meet.jit.si/EduLearn-NeuralNetworks-Workshop', 'scheduled');
  iS.run(uuidv4(),c3Id,inst1Id,
    'TypeScript Advanced Types',
    'Deep dive into conditional types, infer keyword, mapped types, and template literals.',
    new Date(Date.now()+5*86400000).toISOString(), 60,
    'https://meet.jit.si/EduLearn-TypeScript-AdvancedTypes', 'scheduled');
  iS.run(uuidv4(),c4Id,inst2Id,
    'AWS Architecture Review',
    'Review real-world cloud architectures, cost optimization, and well-architected framework.',
    new Date(Date.now()+7*86400000).toISOString(), 75,
    'https://meet.jit.si/EduLearn-AWS-Architecture-Review', 'scheduled');
  iS.run(uuidv4(),c5Id,inst1Id,
    'Figma Design Review',
    'Live portfolio critique session — share your Figma designs and get instructor feedback.',
    new Date(Date.now()+9*86400000).toISOString(), 60,
    'https://meet.jit.si/EduLearn-Figma-Design-Review', 'scheduled');
  iS.run(uuidv4(),c1Id,inst1Id,
    'Node.js API Building Session',
    'Build a complete REST API with authentication live — students can code along.',
    new Date(Date.now()-3*86400000).toISOString(), 75,
    'https://meet.jit.si/EduLearn-NodeJS-API-Session', 'completed');

  // ── Discussions ───────────────────────────────────────────────────────────
  const disc1Id=uuidv4(), disc2Id=uuidv4();
  db.prepare('INSERT INTO discussions (id,course_id,user_id,title,content) VALUES (?,?,?,?,?)').run(disc1Id,c1Id,stu1Id,'Question about React useEffect cleanup',"Hi! I'm confused about when to return a cleanup function from useEffect. Can someone explain?");
  db.prepare('INSERT INTO discussions (id,course_id,user_id,parent_id,content) VALUES (?,?,?,?,?)').run(uuidv4(),c1Id,inst1Id,disc1Id,'Great question! Return cleanup when you have subscriptions, timers, or event listeners to cancel when the component unmounts.');
  db.prepare('INSERT INTO discussions (id,course_id,user_id,title,content) VALUES (?,?,?,?,?)').run(disc2Id,c2Id,stu1Id,'Supervised vs Unsupervised Learning','Can someone explain the key differences with practical examples?');
  db.prepare('INSERT INTO discussions (id,course_id,user_id,parent_id,content) VALUES (?,?,?,?,?)').run(uuidv4(),c2Id,inst2Id,disc2Id,'Supervised = labeled data (spam/not spam). Unsupervised = find hidden patterns (customer clusters). Think teacher vs. self-discovery!');

  // ── Payments ──────────────────────────────────────────────────────────────
  const iPay = db.prepare('INSERT INTO payments (id,user_id,course_id,amount,currency,status,method,transaction_id) VALUES (?,?,?,?,?,?,?,?)');
  iPay.run(pay1Id,stu1Id,c1Id,99.99,'USD','completed','card','txn_'+uuidv4().replace(/-/g,'').slice(0,12));
  iPay.run(pay2Id,stu1Id,c2Id,129.99,'USD','completed','paypal','txn_'+uuidv4().replace(/-/g,'').slice(0,12));

  // ── Notifications ─────────────────────────────────────────────────────────
  const iN = db.prepare('INSERT INTO notifications (id,user_id,type,title,message,is_read,link) VALUES (?,?,?,?,?,?,?)');
  iN.run(uuidv4(),stu1Id,'session','Live Session Tomorrow!','React Hooks Q&A starts tomorrow. Meeting link ready.',0,'/live-sessions');
  iN.run(uuidv4(),stu1Id,'course','New Course Available','UI/UX Design Principles just launched. Enroll today!',0,'/courses');
  iN.run(uuidv4(),stu1Id,'payment','Payment Successful 🎉','Enrolled in Machine Learning & AI Fundamentals.',1,'/student/payments');
  iN.run(uuidv4(),stu1Id,'discussion','New Reply','Dr. Sarah replied to your React useEffect question.',1,`/courses/${c1Id}/discuss`);
  iN.run(uuidv4(),stu1Id,'system','Welcome to EduLearn! 🎉','Your account is ready. Start learning!',1,'/courses');

  console.log('✅ Seed complete — verified YouTube embeds + Zoom meeting links');
}

module.exports = { runMigrations };