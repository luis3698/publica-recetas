// auth.js - Helpers de JWT y middleware de autenticación
import jwt from 'jsonwebtoken';
import { db } from './db.js';

const isProd = process.env.NODE_ENV === 'production';

// El secreto DEBE venir por variable de entorno. En producción es obligatorio;
// en desarrollo se permite un valor por defecto para arrancar sin configuración.
export const JWT_SECRET =
    process.env.JWT_SECRET || (isProd ? '' : 'dev-secret-solo-para-desarrollo');

if (!JWT_SECRET) {
    throw new Error(
        'Falta la variable de entorno JWT_SECRET. Es obligatoria en producción. ' +
        'Copia .env.example a .env y define un valor seguro.'
    );
}

const TOKEN_EXPIRY = '7d';

export function signToken(userId) {
    return jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

// Middleware: exige un token válido y carga el usuario en req.user
export function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ error: 'auth/no-token' });
    }

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid);
        if (!user) {
            return res.status(401).json({ error: 'auth/user-not-found' });
        }
        req.user = user;
        next();
    } catch {
        return res.status(401).json({ error: 'auth/invalid-token' });
    }
}
