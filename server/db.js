// db.js - Conexión y esquema de la base de datos SQLite (módulo nativo node:sqlite)
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, 'recetas.db'));

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name  TEXT DEFAULT '',
    photo_url     TEXT DEFAULT '',
    biografia     TEXT DEFAULT '',
    genero        TEXT DEFAULT '',
    created_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recetas (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nombre      TEXT NOT NULL,
    descripcion TEXT DEFAULT '',
    imagen_url  TEXT DEFAULT '',
    categoria   TEXT DEFAULT '',
    tiempo_min  INTEGER DEFAULT 0,
    porciones   INTEGER DEFAULT 0,
    dificultad  TEXT DEFAULT '',
    created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ingredientes (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    receta_id TEXT NOT NULL REFERENCES recetas(id) ON DELETE CASCADE,
    nombre    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS likes (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receta_id  TEXT NOT NULL REFERENCES recetas(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, receta_id)
);

CREATE TABLE IF NOT EXISTS comentarios (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    receta_id  TEXT NOT NULL REFERENCES recetas(id) ON DELETE CASCADE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    texto      TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recetas_user       ON recetas(user_id);
CREATE INDEX IF NOT EXISTS idx_ingredientes_receta ON ingredientes(receta_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_receta  ON comentarios(receta_id);
`);

// Migración: agrega columnas nuevas a bases de datos creadas antes de esta versión
const recetaCols = db.prepare('PRAGMA table_info(recetas)').all().map((c) => c.name);
function ensureRecetaColumn(name, ddl) {
    if (!recetaCols.includes(name)) {
        db.exec(`ALTER TABLE recetas ADD COLUMN ${ddl}`);
        recetaCols.push(name);
    }
}
ensureRecetaColumn('categoria', "categoria TEXT DEFAULT ''");
ensureRecetaColumn('tiempo_min', 'tiempo_min INTEGER DEFAULT 0');
ensureRecetaColumn('porciones', 'porciones INTEGER DEFAULT 0');
ensureRecetaColumn('dificultad', "dificultad TEXT DEFAULT ''");

// Convierte un usuario de la BD al formato público que consume el frontend
export function publicUser(row) {
    if (!row) return null;
    return {
        uid: row.id,
        email: row.email,
        displayName: row.display_name || '',
        photoUrl: row.photo_url || '',
        biografia: row.biografia || '',
        genero: row.genero || '',
    };
}

// Arma una receta completa (ingredientes, likes y comentarios) con el mismo
// formato de documento que usaba Firestore, para no romper las vistas
export function serializeReceta(row) {
    if (!row) return null;

    const ingredientes = db
        .prepare('SELECT nombre FROM ingredientes WHERE receta_id = ? ORDER BY id')
        .all(row.id)
        .map((i) => i.nombre);

    const likes = db
        .prepare('SELECT user_id FROM likes WHERE receta_id = ?')
        .all(row.id)
        .map((l) => l.user_id);

    const comentarios = db
        .prepare(`
            SELECT c.id, c.texto, c.created_at, u.id AS user_id, u.display_name, u.photo_url
            FROM comentarios c
            JOIN users u ON u.id = c.user_id
            WHERE c.receta_id = ?
            ORDER BY c.id
        `)
        .all(row.id)
        .map((c) => ({
            id: c.id,
            texto: c.texto,
            createdAt: c.created_at,
            usuario: {
                userId: c.user_id,
                displayName: c.display_name || '',
                photoUrl: c.photo_url || '',
            },
        }));

    return {
        id: row.id,
        name: row.nombre,
        descripcionR: row.descripcion,
        imageUrl: row.imagen_url,
        categoria: row.categoria || '',
        tiempoMin: row.tiempo_min || 0,
        porciones: row.porciones || 0,
        dificultad: row.dificultad || '',
        user: row.user_id,
        createdAt: row.created_at,
        ingredientes,
        likes,
        comentarios,
    };
}

export function getRecetaRow(id) {
    return db.prepare('SELECT * FROM recetas WHERE id = ?').get(id);
}

// Estadísticas globales para la portada
export function globalStats() {
    const recetas = db.prepare('SELECT COUNT(*) AS n FROM recetas').get().n;
    const likes = db.prepare('SELECT COUNT(*) AS n FROM likes').get().n;
    const usuarios = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
    return { recetas, likes, usuarios };
}

// Estadísticas públicas de un usuario (para la página de perfil)
export function userStats(userId) {
    const recetasCount = db
        .prepare('SELECT COUNT(*) AS n FROM recetas WHERE user_id = ?')
        .get(userId).n;

    const likesRecibidos = db
        .prepare(`
            SELECT COUNT(*) AS n FROM likes l
            JOIN recetas r ON r.id = l.receta_id
            WHERE r.user_id = ?
        `)
        .get(userId).n;

    return { recetasCount, likesRecibidos };
}
