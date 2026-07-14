// recetas.routes.js - CRUD de recetas, likes y comentarios
import { Router } from 'express';
import { nanoid } from 'nanoid';
import { db, serializeReceta, getRecetaRow } from '../db.js';
import { requireAuth } from '../auth.js';
import { upload, optimizeUpload } from '../upload.js';

const router = Router();

// Parsea el campo ingredientes que llega como JSON dentro del multipart
function parseIngredientes(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function replaceIngredientes(recetaId, ingredientes) {
    db.prepare('DELETE FROM ingredientes WHERE receta_id = ?').run(recetaId);
    const insert = db.prepare('INSERT INTO ingredientes (receta_id, nombre) VALUES (?, ?)');
    for (const nombre of ingredientes) {
        const limpio = String(nombre).trim();
        if (limpio) insert.run(recetaId, limpio);
    }
}

// Normaliza los metadatos opcionales (llegan como texto en el multipart)
function parseMeta(body) {
    const tiempo = parseInt(body.tiempoMin, 10);
    const porciones = parseInt(body.porciones, 10);
    return {
        categoria: (body.categoria || '').trim(),
        dificultad: (body.dificultad || '').trim(),
        tiempoMin: Number.isFinite(tiempo) && tiempo > 0 ? tiempo : 0,
        porciones: Number.isFinite(porciones) && porciones > 0 ? porciones : 0,
    };
}

// Recetas de la comunidad con paginación, búsqueda, filtro y orden.
// Parámetros: page, limit, q (nombre/ingrediente), categoria, user, orden
// orden: 'recientes' (def.) | 'populares' | 'nombre'
router.get('/', (req, res) => {
    const where = [];
    const args = [];

    if (req.query.categoria) {
        where.push('r.categoria = ?');
        args.push(req.query.categoria);
    }
    if (req.query.user) {
        where.push('r.user_id = ?');
        args.push(req.query.user);
    }
    if (req.query.q) {
        const like = `%${req.query.q.trim()}%`;
        where.push(
            '(r.nombre LIKE ? OR EXISTS (SELECT 1 FROM ingredientes i WHERE i.receta_id = r.id AND i.nombre LIKE ?))'
        );
        args.push(like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    let orderSql = 'ORDER BY r.created_at DESC';
    if (req.query.orden === 'nombre') {
        orderSql = 'ORDER BY r.nombre COLLATE NOCASE ASC';
    } else if (req.query.orden === 'populares') {
        orderSql = 'ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.receta_id = r.id) DESC, r.created_at DESC';
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const offset = (page - 1) * limit;

    const total = db.prepare(`SELECT COUNT(*) AS n FROM recetas r ${whereSql}`).get(...args).n;
    const rows = db
        .prepare(`SELECT r.* FROM recetas r ${whereSql} ${orderSql} LIMIT ? OFFSET ?`)
        .all(...args, limit, offset);

    res.json({
        recetas: rows.map(serializeReceta),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
    });
});

// Recetas del usuario autenticado
router.get('/mias', requireAuth, (req, res) => {
    const rows = db
        .prepare('SELECT * FROM recetas WHERE user_id = ? ORDER BY created_at DESC')
        .all(req.user.id);
    res.json({ recetas: rows.map(serializeReceta) });
});

// Recetas a las que el usuario autenticado dio me gusta
router.get('/megusta', requireAuth, (req, res) => {
    const rows = db
        .prepare(`
            SELECT r.* FROM recetas r
            JOIN likes l ON l.receta_id = r.id
            WHERE l.user_id = ?
            ORDER BY l.created_at DESC
        `)
        .all(req.user.id);
    res.json({ recetas: rows.map(serializeReceta) });
});

// Una receta por id
router.get('/:id', (req, res) => {
    const row = getRecetaRow(req.params.id);
    if (!row) {
        return res.status(404).json({ error: 'receta/not-found' });
    }
    res.json({ receta: serializeReceta(row) });
});

// Crear receta (imagen opcional)
router.post('/', requireAuth, upload.single('image'), optimizeUpload, (req, res) => {
    const { name, descripcionR } = req.body || {};
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'receta/missing-name' });
    }

    const id = nanoid(6);
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';
    const meta = parseMeta(req.body);

    db.prepare(
        `INSERT INTO recetas (id, user_id, nombre, descripcion, imagen_url, categoria, tiempo_min, porciones, dificultad)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
        id, req.user.id, name.trim(), descripcionR || '', imageUrl,
        meta.categoria, meta.tiempoMin, meta.porciones, meta.dificultad
    );

    replaceIngredientes(id, parseIngredientes(req.body.ingredientes));

    res.status(201).json({ receta: serializeReceta(getRecetaRow(id)) });
});

// Actualizar receta propia (imagen opcional: si no llega, se conserva la anterior)
router.put('/:id', requireAuth, upload.single('image'), optimizeUpload, (req, res) => {
    const row = getRecetaRow(req.params.id);
    if (!row) {
        return res.status(404).json({ error: 'receta/not-found' });
    }
    if (row.user_id !== req.user.id) {
        return res.status(403).json({ error: 'receta/forbidden' });
    }

    const { name, descripcionR } = req.body || {};
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : row.imagen_url;
    const meta = parseMeta(req.body);

    db.prepare(
        `UPDATE recetas
         SET nombre = ?, descripcion = ?, imagen_url = ?, categoria = ?, tiempo_min = ?, porciones = ?, dificultad = ?
         WHERE id = ?`
    ).run(
        name?.trim() || row.nombre,
        descripcionR ?? row.descripcion,
        imageUrl,
        req.body.categoria !== undefined ? meta.categoria : row.categoria,
        req.body.tiempoMin !== undefined ? meta.tiempoMin : row.tiempo_min,
        req.body.porciones !== undefined ? meta.porciones : row.porciones,
        req.body.dificultad !== undefined ? meta.dificultad : row.dificultad,
        row.id
    );

    if (req.body.ingredientes !== undefined) {
        replaceIngredientes(row.id, parseIngredientes(req.body.ingredientes));
    }

    res.json({ receta: serializeReceta(getRecetaRow(row.id)) });
});

// Eliminar receta propia
router.delete('/:id', requireAuth, (req, res) => {
    const row = getRecetaRow(req.params.id);
    if (!row) {
        return res.status(404).json({ error: 'receta/not-found' });
    }
    if (row.user_id !== req.user.id) {
        return res.status(403).json({ error: 'receta/forbidden' });
    }

    db.prepare('DELETE FROM recetas WHERE id = ?').run(row.id);
    res.json({ ok: true });
});

// Alternar me gusta
router.post('/:id/like', requireAuth, (req, res) => {
    const row = getRecetaRow(req.params.id);
    if (!row) {
        return res.status(404).json({ error: 'receta/not-found' });
    }

    const existing = db
        .prepare('SELECT 1 FROM likes WHERE user_id = ? AND receta_id = ?')
        .get(req.user.id, row.id);

    if (existing) {
        db.prepare('DELETE FROM likes WHERE user_id = ? AND receta_id = ?').run(req.user.id, row.id);
    } else {
        db.prepare('INSERT INTO likes (user_id, receta_id) VALUES (?, ?)').run(req.user.id, row.id);
    }

    const likes = db
        .prepare('SELECT user_id FROM likes WHERE receta_id = ?')
        .all(row.id)
        .map((l) => l.user_id);

    res.json({ likes, liked: !existing });
});

// Agregar comentario
router.post('/:id/comentarios', requireAuth, (req, res) => {
    const row = getRecetaRow(req.params.id);
    if (!row) {
        return res.status(404).json({ error: 'receta/not-found' });
    }

    const texto = (req.body?.texto || '').trim();
    if (!texto) {
        return res.status(400).json({ error: 'comentario/empty' });
    }

    const result = db
        .prepare('INSERT INTO comentarios (receta_id, user_id, texto) VALUES (?, ?, ?)')
        .run(row.id, req.user.id, texto);

    const comentario = {
        id: Number(result.lastInsertRowid),
        texto,
        usuario: {
            userId: req.user.id,
            displayName: req.user.display_name || '',
            photoUrl: req.user.photo_url || '',
        },
    };

    res.status(201).json({ comentario });
});

// Editar un comentario propio
router.put('/:id/comentarios/:cid', requireAuth, (req, res) => {
    const receta = getRecetaRow(req.params.id);
    if (!receta) {
        return res.status(404).json({ error: 'receta/not-found' });
    }

    const cid = parseInt(req.params.cid, 10);
    const comentario = db
        .prepare('SELECT * FROM comentarios WHERE id = ? AND receta_id = ?')
        .get(cid, receta.id);
    if (!comentario) {
        return res.status(404).json({ error: 'comentario/not-found' });
    }
    // Solo el autor puede editar su comentario
    if (comentario.user_id !== req.user.id) {
        return res.status(403).json({ error: 'comentario/forbidden' });
    }

    const texto = (req.body?.texto || '').trim();
    if (!texto) {
        return res.status(400).json({ error: 'comentario/empty' });
    }

    db.prepare('UPDATE comentarios SET texto = ? WHERE id = ?').run(texto, cid);

    res.json({
        comentario: {
            id: cid,
            texto,
            usuario: {
                userId: req.user.id,
                displayName: req.user.display_name || '',
                photoUrl: req.user.photo_url || '',
            },
        },
    });
});

// Eliminar un comentario (lo puede borrar su autor o el dueño de la receta)
router.delete('/:id/comentarios/:cid', requireAuth, (req, res) => {
    const receta = getRecetaRow(req.params.id);
    if (!receta) {
        return res.status(404).json({ error: 'receta/not-found' });
    }

    const cid = parseInt(req.params.cid, 10);
    const comentario = db
        .prepare('SELECT * FROM comentarios WHERE id = ? AND receta_id = ?')
        .get(cid, receta.id);
    if (!comentario) {
        return res.status(404).json({ error: 'comentario/not-found' });
    }
    if (comentario.user_id !== req.user.id && receta.user_id !== req.user.id) {
        return res.status(403).json({ error: 'comentario/forbidden' });
    }

    db.prepare('DELETE FROM comentarios WHERE id = ?').run(cid);
    res.json({ ok: true });
});

export default router;
