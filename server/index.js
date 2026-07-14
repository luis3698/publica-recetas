// index.js - Punto de entrada del servidor Express
import 'dotenv/config'; // carga .env antes que cualquier otro módulo lea process.env
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import recetasRoutes from './routes/recetas.routes.js';
import { uploadsDir } from './upload.js';
import { globalStats } from './db.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Imágenes subidas (recetas y fotos de perfil)
app.use('/uploads', express.static(uploadsDir));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/recetas', recetasRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Estadísticas globales para la portada
app.get('/api/stats', (req, res) => res.json(globalStats()));

// Manejador de errores (multer, JSON inválido, etc.)
app.use((err, req, res, next) => {
    console.error(err.message);
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'upload/file-too-large' });
    }
    res.status(500).json({ error: 'server/internal-error' });
});

app.listen(PORT, () => {
    console.log(`API de recetas escuchando en http://localhost:${PORT}`);
});
