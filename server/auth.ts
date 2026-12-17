import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db, verifyPassword } from './db.js';

const configuredSessionSecret = process.env.SESSION_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && (!configuredSessionSecret || configuredSessionSecret.length < 32)) {
  throw new Error('SESSION_SECRET must contain at least 32 characters in production');
}
const SESSION_SECRET = configuredSessionSecret || crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'ga_admin_session';
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

// In-memory active session registry with timestamps
interface SessionData {
  sessionId: string;
  email: string;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionData>();

// Rate-limiting for failed login attempts to prevent brute-force attacks
interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
}
const loginRateLimitMap = new Map<string, RateLimitEntry>();

export function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = loginRateLimitMap.get(ip);
  if (!entry) return { allowed: true, retryAfterSeconds: 0 };

  if (entry.blockedUntil > now) {
    const remaining = Math.ceil((entry.blockedUntil - now) / 1000);
    return { allowed: false, retryAfterSeconds: remaining };
  }

  // Reset if expired
  if (entry.blockedUntil <= now && entry.attempts >= 5) {
    loginRateLimitMap.delete(ip);
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginRateLimitMap.get(ip) || { attempts: 0, blockedUntil: 0 };
  entry.attempts += 1;
  if (entry.attempts >= 5) {
    entry.blockedUntil = now + 15 * 60 * 1000; // Block for 15 minutes
  }
  loginRateLimitMap.set(ip, entry);
}

export function resetLoginAttempts(ip: string): void {
  loginRateLimitMap.delete(ip);
}

// Generate cryptographically secure signed session token
export function createSessionToken(email: string): string {
  const now = Date.now();
  for (const [sessionId, session] of activeSessions) {
    if (session.expiresAt <= now) activeSessions.delete(sessionId);
  }

  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + SESSION_MAX_AGE_MS;
  
  // Store session in registry
  activeSessions.set(sessionId, {
    sessionId,
    email,
    expiresAt
  });

  const payload = `${sessionId}:${expiresAt}:${email}`;
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const token = Buffer.from(`${payload}:${signature}`).toString('base64url');
  return token;
}

export function verifySessionToken(token: string): { valid: boolean; email?: string; sessionId?: string } {
  try {
    if (!token) return { valid: false };
    const decoded = Buffer.from(token, 'base64url').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 4) return { valid: false };

    const [sessionId, expiresAtStr, email, signature] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);
    const now = Date.now();

    if (isNaN(expiresAt) || now > expiresAt) {
      activeSessions.delete(sessionId);
      return { valid: false };
    }

    const payload = `${sessionId}:${expiresAtStr}:${email}`;
    const expectedSignature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return { valid: false };
    }

    const session = activeSessions.get(sessionId);
    if (!session || session.expiresAt < now || session.email.toLowerCase() !== email.toLowerCase()) {
      return { valid: false };
    }

    return { valid: true, email, sessionId };
  } catch (err) {
    return { valid: false };
  }
}

export function destroySession(sessionId: string): void {
  activeSessions.delete(sessionId);
}

// Express Middleware: Protect Admin API routes
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  // Extract token from cookie or Authorization header
  let token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.substring(7);
  }

  if (!token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Admin authentication required to access this resource.'
    });
    return;
  }

  const { valid, email, sessionId } = verifySessionToken(token);
  if (!valid || !email || !sessionId) {
    // Clear invalid cookie
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });
    res.status(401).json({
      error: 'SessionExpired',
      message: 'Admin session is invalid or has expired. Please log in again.'
    });
    return;
  }

  // Attach verified user to request
  (req as any).adminUser = { email, sessionId };
  next();
}

export { SESSION_COOKIE_NAME, SESSION_MAX_AGE_MS };
