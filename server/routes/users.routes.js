// users.routes.js - Perfil de usuario: consulta, edición y eliminación de cuenta
import { Router } from 'express';
import { db, publicUser, userStats } from '../db.js';
import { requireAuth } from '../auth.js';
import { upload, optimizeUpload } from '../upload.js';

const router = Router();

// Actualiza el perfil del usuario autenticado (nombre, biografía, género y foto opcional)
router.put('/me', requireAuth, upload.single('photo'), optimizeUpload, (req, res) => {
    const { displayName, biografia, genero } = req.body || {};
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : req.user.photo_url;

    db.prepare(
        'UPDATE users SET display_name = ?, biografia = ?, genero = ?, photo_url = ? WHERE id = ?'
    ).run(
        displayName ?? req.user.display_name,
        biografia ?? req.user.biografia,
        genero ?? req.user.genero,
        photoUrl,
        req.user.id
    );

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: publicUser(user) });
});

// Elimina la cuenta y, en cascada, sus recetas, likes y comentarios
router.delete('/me', requireAuth, (req, res) => {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
    res.json({ ok: true });
});

// Perfil público de cualquier usuario, con estadísticas (autor de una receta)
router.get('/:id', (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) {
        return res.status(404).json({ error: 'user/not-found' });
    }
    const { email, ...perfil } = publicUser(user);
    res.json({ user: { ...perfil, stats: userStats(user.id) } });
});

export default router;
