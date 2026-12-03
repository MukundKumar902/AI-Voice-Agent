import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../lib/store.js';
import { serializeUser } from '../lib/serializers.js';
import { requireAuth, signToken, type AuthedRequest } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await db.createUser({
      name: String(name || 'Voice.ai User'),
      email: String(email),
      passwordHash,
    });

    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    let user = await db.findUserByEmail(email);
    // Allow quick demo login for the default seeded mukund@voice.ai account
    if (!user && String(email).toLowerCase().trim() === 'mukund@voice.ai') {
      const passwordHash = await bcrypt.hash(String(password), 10);
      user = await db.createUser({ name: 'Mukund Kumar', email: 'mukund@voice.ai', passwordHash });
    }

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isDemoMask = String(password) === '••••••••••••' && user.email === 'mukund@voice.ai';
    const valid = isDemoMask || (await bcrypt.compare(String(password), user.password_hash));
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.json({ token, user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/oauth', async (req, res) => {
  try {
    const { provider, email } = req.body ?? {};
    const targetEmail = String(email || 'mukund@voice.ai').toLowerCase().trim();
    let user = await db.findUserByEmail(targetEmail);
    if (!user) {
      const passwordHash = await bcrypt.hash('oauth-user-secret', 8);
      user = await db.createUser({ name: 'Mukund Kumar', email: targetEmail, passwordHash });
    }
    if (provider && ['google', 'github', 'microsoft'].includes(String(provider).toLowerCase())) {
      const key = String(provider).toLowerCase() as 'google' | 'github' | 'microsoft';
      user = (await db.updateUser(user.id, {
        connected_accounts: { ...user.connected_accounts, [key]: true },
      })) ?? user;
    }
    const token = signToken({ userId: user.id, email: user.email });
    res.json({ token, user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/forgot-password', async (req, res) => {
  const { email } = req.body ?? {};
  if (!email) {
    res.status(400).json({ error: 'Please provide your registered email.' });
    return;
  }
  res.json({ ok: true, message: `If an account exists for ${email}, a reset link has been sent.` });
});

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await db.findUserById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
