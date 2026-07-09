// =============================================================================
// AUTH SERVICE – JWT simulation, login, register, token management
// Mirrors a real Express + JWT backend; token is stored in localStorage.
// =============================================================================

import { v4 as uuidv4 } from 'uuid';
import bcryptjs from './bcrypt';
import { UserRepo, NotificationRepo } from './db';
import type { User, TokenPayload, UserRole } from '../types';

const TOKEN_KEY = 'edulearn_token';
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// ---------------------------------------------------------------------------
// JWT-like token helpers (base64 encoded JSON for demo)
// ---------------------------------------------------------------------------
function encodeToken(payload: TokenPayload): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  // In production, signature would use HMAC-SHA256 with a secret
  const signature = btoa(payload.userId + payload.email + payload.exp);
  return `${header}.${body}.${signature}`;
}

function decodeToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload: TokenPayload = JSON.parse(atob(parts[1]));
    if (payload.exp < Date.now()) {
      localStorage.removeItem(TOKEN_KEY);
      return null; // Token expired
    }
    return payload;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// AUTH OPERATIONS
// ---------------------------------------------------------------------------

/** Register a new user and return a signed token */
export async function register(
  name: string,
  email: string,
  password: string,
  role: UserRole = 'student'
): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
  // Simulate network delay
  await delay(600);

  // Validation
  if (!name.trim()) throw new Error('Name is required');
  if (!email.includes('@')) throw new Error('Invalid email address');
  if (password.length < 6) throw new Error('Password must be at least 6 characters');

  // Check duplicate
  const existing = UserRepo.findByEmail(email);
  if (existing) throw new Error('An account with this email already exists');

  // Create user
  const passwordHash = bcryptjs.hashSync(password);
  const user = UserRepo.create({ name, email, passwordHash, role, isActive: true });

  // Send welcome notification
  NotificationRepo.create({
    userId: user.id,
    type: 'system',
    title: 'Welcome to EduLearn! 🎉',
    message: `Hi ${name}, your account has been created successfully. Start exploring our courses!`,
    isRead: false,
    link: '/courses',
  });

  // Issue token
  const payload: TokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + TOKEN_EXPIRY_MS,
  };
  const token = encodeToken(payload);
  localStorage.setItem(TOKEN_KEY, token);

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

/** Login with email and password, returns token */
export async function login(
  email: string,
  password: string
): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
  await delay(600);

  if (!email || !password) throw new Error('Email and password are required');

  const user = UserRepo.findByEmail(email);
  if (!user) throw new Error('Invalid email or password');
  if (!user.isActive) throw new Error('Your account has been deactivated. Contact support.');

  const valid = bcryptjs.compareSync(password, user.passwordHash);
  if (!valid) throw new Error('Invalid email or password');

  const payload: TokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + TOKEN_EXPIRY_MS,
  };
  const token = encodeToken(payload);
  localStorage.setItem(TOKEN_KEY, token);

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

/** Logout – remove token */
export function logout(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/** Get current authenticated user from stored token */
export function getCurrentUser(): Omit<User, 'passwordHash'> | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  const payload = decodeToken(token);
  if (!payload) return null;

  const user = UserRepo.findById(payload.userId);
  if (!user || !user.isActive) return null;

  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}

/** Check if user is authenticated */
export function isAuthenticated(): boolean {
  return getCurrentUser() !== null;
}

/** Update current user's profile */
export async function updateProfile(
  userId: string,
  updates: { name?: string; bio?: string; email?: string }
): Promise<Omit<User, 'passwordHash'>> {
  await delay(400);
  const user = UserRepo.update(userId, updates);
  if (!user) throw new Error('User not found');
  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}

/** Change password */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await delay(400);
  const user = UserRepo.findById(userId);
  if (!user) throw new Error('User not found');
  if (!bcryptjs.compareSync(currentPassword, user.passwordHash)) {
    throw new Error('Current password is incorrect');
  }
  if (newPassword.length < 6) throw new Error('New password must be at least 6 characters');
  UserRepo.update(userId, { passwordHash: bcryptjs.hashSync(newPassword) });
}

// Simulate async delay
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Generate a fake transaction ID for payments
export function generateTransactionId(): string {
  return 'txn_' + uuidv4().replace(/-/g, '').slice(0, 16);
}
