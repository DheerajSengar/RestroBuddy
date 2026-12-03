import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/client.js';
import { requireAuth, signToken, type AuthenticatedRequest, type UserRole } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
}

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration data', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'Email is already registered' });
    return;
  }

  const hash = bcrypt.hashSync(parsed.data.password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(parsed.data.name, parsed.data.email.toLowerCase(), hash, 'customer');

  const user = {
    id: Number(result.lastInsertRowid),
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    role: 'customer' as UserRole,
  };

  res.status(201).json({ user, token: signToken(user) });
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid credentials payload' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?')
    .get(parsed.data.email.toLowerCase()) as UserRow | undefined;

  if (!row || !bcrypt.compareSync(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const user = { id: row.id, name: row.name, email: row.email, role: row.role };
  res.json({ user, token: signToken(user) });
});

router.get('/me', requireAuth(), (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

export default router;
