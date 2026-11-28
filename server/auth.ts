import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { SESSION_COOKIE, SESSION_TTL_MS, isProduction } from './config';
import { db } from './db';
import { admins, sessions } from './db/schema';

export type AdminSession = {
  sessionId: string;
  adminId: string;
  email: string;
  expiresAt: Date;
};

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(adminId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    adminId,
    tokenHash: hashToken(token),
    expiresAt,
  });

  // Opportunistic cleanup of expired sessions.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));

  return { token, expiresAt };
}

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: isProduction,
  path: '/',
};

export function setSessionCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

export async function getSession(req: Request): Promise<AdminSession | null> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string' || token.length === 0) return null;

  const [row] = await db
    .select({
      sessionId: sessions.id,
      adminId: admins.id,
      email: admins.email,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(admins, eq(admins.id, sessions.adminId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  return row ?? null;
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = await getSession(req);

  if (!session) {
    res.status(401).json({ error: 'Admin sign in required.' });
    return;
  }

  res.locals.session = session;
  next();
}
