import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { clearSessionCookie, createSession, getSession, hashToken, setSessionCookie } from '../auth';
import { SESSION_COOKIE } from '../config';
import { db } from '../db';
import { admins, sessions } from '../db/schema';
import { verifyPassword } from '../password';
import { firstIssue, loginSchema } from '../validation';

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const [admin] = await db
    .select()
    .from(admins)
    .where(eq(admins.email, parsed.data.email))
    .limit(1);

  const passwordMatches = admin
    ? await verifyPassword(parsed.data.password, admin.passwordHash)
    : false;

  if (!admin || !passwordMatches) {
    res.status(401).json({ error: 'Sign in failed. Check the email and password.' });
    return;
  }

  const { token, expiresAt } = await createSession(admin.id);
  setSessionCookie(res, token, expiresAt);

  res.json({ email: admin.email });
});

authRouter.get('/me', async (req, res) => {
  const session = await getSession(req);

  if (!session) {
    res.status(401).json({ error: 'Admin sign in required.' });
    return;
  }

  res.json({ email: session.email });
});

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];

  if (typeof token === 'string' && token.length > 0) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }

  clearSessionCookie(res);
  res.json({ ok: true });
});
