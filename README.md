# Publica Recetas 🍜 — Vue 3 + Vite + Express + SQLite

Aplicación web para descubrir, crear y compartir recetas de cocina. El frontend está hecho con **Vue 3 + Vite + Pinia + Ant Design Vue**, y el backend con **Express + SQLite** (autenticación JWT, subida de imágenes y base de datos relacional).

> 📋 El historial cronológico de cambios del proyecto está en [SEGUIMIENTO.md](SEGUIMIENTO.md).
> 📕 El **Manual de Funcionalidad** completo (PDF, 60 páginas, con capturas reales) está en [docs/Manual-Funcionalidad-PublicaRecetas.pdf](docs/Manual-Funcionalidad-PublicaRecetas.pdf).
> ℹ️ Hasta julio de 2026 el proyecto usaba Firebase (Firestore/Auth/Storage); fue migrado a un backend propio con SQL. Ver la bitácora para los detalles.

## Características Principales 🌟

- **Registro y login** 📝 — cuentas con email y contraseña (hash bcrypt + tokens JWT).
- **Perfil de usuario** 📷 — foto, nombre, biografía y género editables; **estadísticas** (recetas y me gusta recibidos); eliminación de cuenta.
- **Gestión de recetas** 🍽️ — crea, edita y elimina tus recetas con imagen, descripción, ingredientes y **metadatos** (categoría, tiempo, porciones, dificultad).
- **Comunidad** ❤️ — explora las recetas de todos, da me gusta, comenta (con **editar/eliminar**), visita el **perfil público** de cada cocinero, **busca** por nombre/ingrediente, **filtra por categoría** y **ordena** por recientes/populares/A-Z (todo paginado en el servidor).
- **Compartir** 🔗 — comparte cualquier receta (Web Share API o copia del enlace).
- **Mis Me Gusta** — página con tus recetas favoritas.

## Interfaz 🎨

- Diseño moderno y responsive con **modo claro/oscuro** conmutable y persistente.
- Sistema de diseño propio con *tokens* CSS (`src/assets/styles/main.css`), tipografía Fraunces + Inter.
- Header *sticky* con menú hamburguesa en móvil; tarjetas de receta reutilizables, *skeletons* de carga y estados vacíos.

## Requisitos

- **Node.js 24 o superior** (el backend usa el  módulo nativo `node:sqlite`).

## Instalación y Ejecución ⚙️

```bash
git clone <URL_DEL_REPOSITORIO>
cd publica-recetas-
npm install

# Levantar backend (puerto 3000) + frontend (puerto 5173) a la vez:
npm run dev:full

# O por separado:
npm run server   # API Express
npm run dev      # Frontend Vite
```

La app queda en `http://localhost:5173`. El frontend redirige `/api` y `/uploads` al backend mediante el proxy de Vite (ver `vite.config.js`).

La base de datos SQLite se crea sola en `server/data/recetas.db` al arrancar el servidor (para empezar de cero basta con borrar ese archivo).

### Variables de entorno

Copia `.env.example` a `.env` y ajústalo. En **desarrollo** funciona sin configurar nada; en **producción** `JWT_SECRET` es **obligatorio** (el servidor no arranca sin él).

```bash
JWT_SECRET=   # obligatorio en producción; genera uno con:
              # node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
PORT=3000
NODE_ENV=development
```

## Estructura del Proyecto 📁

```
├── server/                  # Backend Express + SQLite
│   ├── index.js             # Punto de entrada de la API (puerto 3000)
│   ├── db.js                # Conexión, esquema SQL y serialización
│   ├── auth.js              # JWT y middleware requireAuth
│   ├── upload.js            # Multer + sharp (optimiza imágenes a WebP ≤1200px)
│   ├── routes/
│   │   ├── auth.routes.js     # /api/auth    → registro, login, sesión
│   │   ├── users.routes.js    # /api/users   → perfil, edición, borrado
│   │   └── recetas.routes.js  # /api/recetas → CRUD, likes, comentarios
│   ├── data/                # recetas.db (SQLite, ignorado por git)
│   └── uploads/             # Imágenes subidas (ignorado por git)
├── src/                     # Frontend Vue 3
│   ├── api.js               # Cliente HTTP (fetch + token JWT)
│   ├── constants.js         # Categorías, dificultades y órdenes
│   ├── assets/styles/       # main.css (sistema de diseño: tokens, tema, utilidades)
│   ├── composables/
│   │   └── useTheme.js      # Modo claro/oscuro persistente
│   ├── stores/
│   │   ├── user.js          # Pinia: sesión y perfil
│   │   └── database.js      # Pinia: recetas, likes, comentarios
│   ├── views/               # Home, Recetas, RecetaCompleta, MisRecetas,
│   │                        # MeGusta, Perfil, Login, Register, Editar,
│   │                        # Blog, SobreNosotros, NotFound
│   ├── components/          # AppHeader, Footer, RecipeCard, RecipeCardSkeleton,
│   │                        # EmptyState, AddForm (crear receta)
│   ├── router.js            # Rutas + guard de autenticación
│   └── main.js              # Punto de entrada
├── SEGUIMIENTO.md           # Bitácora cronológica del proyecto
└── vite.config.js           # Config de Vite (proxy /api y /uploads)
```

## Base de Datos 🗄️

Esquema relacional en SQLite (se crea automáticamente):

| Tabla | Contenido |
|-------|-----------|
| `users` | Cuentas: email, hash de contraseña, nombre, foto, biografía, género |
| `recetas` | Recetas: nombre, descripción, imagen, categoría, tiempo, porciones, dificultad, autor (FK a users) |
| `ingredientes` | Ingredientes de cada receta (FK a recetas) |
| `likes` | Me gusta (FK usuario + receta, clave compuesta) |
| `comentarios` | Comentarios (FK usuario + receta) |

Las claves foráneas usan `ON DELETE CASCADE`: al borrar una cuenta o receta se limpia todo lo relacionado.

## API REST 🔌

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Crear cuenta → token + usuario |
| POST | `/api/auth/login` | — | Iniciar sesión → token + usuario |
| GET | `/api/auth/me` | ✔ | Usuario de la sesión actual |
| PUT | `/api/users/me` | ✔ | Editar perfil (multipart, foto opcional) |
| DELETE | `/api/users/me` | ✔ | Eliminar cuenta |
| GET | `/api/users/:id` | — | Perfil público + estadísticas de un usuario |
| GET | `/api/stats` | — | Estadísticas globales (recetas, likes, usuarios) |
| GET | `/api/recetas` | — | Recetas con paginación y filtros: `?page&limit&q&categoria&user&orden` |
| GET | `/api/recetas/mias` | ✔ | Mis recetas |
| GET | `/api/recetas/megusta` | ✔ | Recetas con mi me gusta |
| GET | `/api/recetas/:id` | — | Una receta |
| POST | `/api/recetas` | ✔ | Crear receta (multipart, imagen opcional) |
| PUT | `/api/recetas/:id` | ✔ | Editar receta propia |
| DELETE | `/api/recetas/:id` | ✔ | Borrar receta propia |
| POST | `/api/recetas/:id/like` | ✔ | Alternar me gusta |
| POST | `/api/recetas/:id/comentarios` | ✔ | Comentar |
| PUT | `/api/recetas/:id/comentarios/:cid` | ✔ | Editar comentario propio |
| DELETE | `/api/recetas/:id/comentarios/:cid` | ✔ | Eliminar comentario (autor o dueño de la receta) |

> Las rutas de autenticación tienen *rate limiting* (máx. 10 intentos por IP cada 15 min).

## Scripts 📜

| Script | Descripción |
|--------|-------------|
| `npm run dev:full` | Backend + frontend en un solo comando |
| `npm run dev` | Solo frontend (Vite, puerto 5173) |
| `npm run server` | Solo backend (Express, puerto 3000) |
| `npm run build` | Build de producción del frontend |
| `npm run preview` | Previsualizar el build |

## Dependencias principales 📦

**Frontend**: [vue](https://www.npmjs.com/package/vue) · [vue-router](https://www.npmjs.com/package/vue-router) · [pinia](https://www.npmjs.com/package/pinia) · [ant-design-vue](https://www.npmjs.com/package/ant-design-vue) · [@ant-design/icons-vue](https://www.npmjs.com/package/@ant-design/icons-vue)

**Backend**: [express](https://www.npmjs.com/package/express) · [bcryptjs](https://www.npmjs.com/package/bcryptjs) · [jsonwebtoken](https://www.npmjs.com/package/jsonwebtoken) · [express-rate-limit](https://www.npmjs.com/package/express-rate-limit) · [multer](https://www.npmjs.com/package/multer) · [sharp](https://www.npmjs.com/package/sharp) · [cors](https://www.npmjs.com/package/cors) · [dotenv](https://www.npmjs.com/package/dotenv) · [nanoid](https://www.npmjs.com/package/nanoid) · `node:sqlite` (nativo de Node)

## Gif de la página

<img src="./src/assets/gif.gif" alt="Demostración de la aplicación" width="500" height="300">
