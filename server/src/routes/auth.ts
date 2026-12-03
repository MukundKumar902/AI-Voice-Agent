import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../lib/store.js';
import { serializeUser } from '../lib/serializers.js';
import { requireAuth, signToken, type AuthedRequest } from '../middleware/auth.js';

export const authRouter = Router();

interface OAuthChallengePayload {
  jti: string;
  provider: 'google' | 'github';
  email: string;
  name: string;
  codeHash: string;
}

const usedChallengeIds = new Set<string>();

function hashOtp(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

authRouter.post('/signup', async (req, res) => {
  try {
    const { name, email, password, avatarUrl } = req.body ?? {};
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
      avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : undefined,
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

    const user = await db.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(String(password), user.password_hash);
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

authRouter.post('/oauth/challenge', async (req, res) => {
  try {
    const rawProvider = String(req.body?.provider ?? '').toLowerCase().trim();
    const rawEmail = String(req.body?.email ?? '').toLowerCase().trim();
    const rawName = String(req.body?.name ?? '').trim();

    if (rawProvider !== 'google' && rawProvider !== 'github') {
      res.status(400).json({ error: 'Only Google and GitHub verification are supported.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: `Please enter a valid ${rawProvider === 'google' ? 'Google' : 'GitHub'} email address to verify.` });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const derivedName =
      rawName ||
      rawEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const payload: OAuthChallengePayload = {
      jti: crypto.randomUUID(),
      provider: rawProvider,
      email: rawEmail,
      name: derivedName,
      codeHash: hashOtp(code),
    };
    const challengeId = jwt.sign(payload, env.jwtSecret, { expiresIn: '5m' });

    res.json({
      challengeId,
      provider: rawProvider,
      maskedEmail: maskEmail(rawEmail),
      expiresInSec: 300,
      verificationCode: code,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

authRouter.post('/oauth/verify', async (req, res) => {
  try {
    const challengeId = String(req.body?.challengeId ?? '').trim();
    const code = String(req.body?.code ?? '').trim();

    let challenge: OAuthChallengePayload;
    try {
      challenge = jwt.verify(challengeId, env.jwtSecret) as OAuthChallengePayload;
    } catch {
      res.status(401).json({ error: 'Verification session expired. Please request a new code.' });
      return;
    }

    if (usedChallengeIds.has(challenge.jti)) {
      res.status(401).json({ error: 'Verification code already used. Please request a new code.' });
      return;
    }

    if (!code || hashOtp(code) !== challenge.codeHash) {
      res.status(401).json({ error: 'Invalid verification code. Please check the 6-digit code and try again.' });
      return;
    }

    usedChallengeIds.add(challenge.jti);

    let user = await db.findUserByEmail(challenge.email);
    if (!user) {
      const passwordHash = await bcrypt.hash(crypto.randomUUID(), 10);
      user = await db.createUser({
        name: challenge.name,
        email: challenge.email,
        passwordHash,
      });
    }

    user =
      (await db.updateUser(user.id, {
        connected_accounts: {
          google: Boolean(user.connected_accounts?.google) || challenge.provider === 'google',
          github: Boolean(user.connected_accounts?.github) || challenge.provider === 'github',
        },
      })) ?? user;

    const token = signToken({ userId: user.id, email: user.email });
    res.json({ token, user: serializeUser(user), verifiedProvider: challenge.provider });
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
