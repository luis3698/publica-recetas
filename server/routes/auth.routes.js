// auth.routes.js - Registro, login y sesión actual
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { nanoid } from 'nanoid';
import { db, publicUser } from '../db.js';
import { signToken, requireAuth } from '../auth.js';

const router = Router();

// Limita los intentos de login/registro por IP para frenar la fuerza bruta:
// máximo 10 intentos cada 15 minutos.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'auth/too-many-requests' },
});

router.post('/register', authLimiter, async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({ error: 'auth/missing-fields' });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: 'auth/weak-password' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
        return res.status(409).json({ error: 'auth/email-already-in-use' });
    }

    const id = nanoid(12);
    const hash = await bcrypt.hash(password, 10);
    const displayName = email.split('@')[0];

    db.prepare(
        'INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)'
    ).run(id, email.toLowerCase(), hash, displayName);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.status(201).json({ token: signToken(id), user: publicUser(user) });
});

router.post('/login', authLimiter, async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({ error: 'auth/missing-fields' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
        return res.status(401).json({ error: 'auth/user-not-found' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
        return res.status(401).json({ error: 'auth/wrong-password' });
    }

    res.json({ token: signToken(user.id), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
});

export default router;
