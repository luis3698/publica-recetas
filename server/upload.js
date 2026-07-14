// upload.js - Subida de imágenes con multer (en memoria) + optimización con sharp
import multer from 'multer';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nanoid } from 'nanoid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.join(__dirname, 'uploads');
mkdirSync(uploadsDir, { recursive: true });

// Guardamos en memoria para poder procesar el buffer con sharp antes de escribir en disco
export const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB de entrada (sharp reduce el tamaño final)
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten imágenes'));
        }
    },
});

// Middleware: si hay archivo, lo redimensiona (máx. 1200px), lo convierte a WebP
// y lo guarda en /uploads. Deja el nombre final en req.file.filename.
export async function optimizeUpload(req, res, next) {
    if (!req.file) return next();
    try {
        const filename = `${nanoid(12)}.webp`;
        await sharp(req.file.buffer)
            .rotate() // respeta la orientación EXIF
            .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(path.join(uploadsDir, filename));
        req.file.filename = filename;
        next();
    } catch (error) {
        next(error);
    }
}
