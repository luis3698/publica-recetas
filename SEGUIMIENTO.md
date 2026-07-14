# 📋 Seguimiento del Proyecto — Publica Recetas

Bitácora cronológica de cambios del proyecto. Cada entrada registra qué se hizo, por qué y qué queda pendiente. **Agregar las entradas nuevas al final de este archivo.**

---

## 2026-07-13 — Auditoría completa y migración de Firebase a SQL

### 1. Revisión del proyecto (errores encontrados)

Auditoría de todo el código. Errores detectados:

| # | Archivo | Error | Gravedad |
|---|---------|-------|----------|
| 1 | `src/router.js` | El guard `redireccion` llamaba a `databaseStore.getUrl()`, **función que no existe** → cualquier ruta desconocida crasheaba la app | Crítica |
| 2 | `src/views/Perfil.vue` | Typo `fileList.valuem` → subir foto de perfil crasheaba | Crítica |
| 3 | `src/views/Recetas.vue` | Mostraba `recipe.description`, campo inexistente (el real es `descripcionR`) → las tarjetas salían sin descripción | Alta |
| 4 | `src/views/RecetaCompleta.vue` | Al comentar una receta sin comentarios previos, `receta.comentarios` era `undefined` → crash. Likes/comentarios sin sesión también crasheaban | Alta |
| 5 | `src/views/Register.vue` | Mensaje de éxito decía "Correo ya registrado, Bienvenido" al **crear** una cuenta | Media |
| 6 | `src/views/MeGusta.vue` | Era un stub con el texto "mgta"; la página no existía | Media |
| 7 | `src/views/NotFound.vue` | Solo mostraba "404" sin estilos ni navegación | Baja |
| 8 | `src/views/Home.vue` | Contenido placeholder en inglés ("Example Brand", "Discover our tours") | Media |
| 9 | `src/router.js` + `App.vue` | Ruta mal escrita `/sobrenosostros` | Baja |
| 10 | `src/views/Editar.vue` | Si fallaba la carga de la receta, `data.name` crasheaba; la actualización **exigía** subir imagen nueva siempre | Alta |
| 11 | `src/views/MisRecetas.vue` | El botón copiar generaba un enlace roto (`/id` en vez de `/receta/id`) | Baja |
| 12 | `src/firebaseConfig.js` | Credenciales de Firebase commiteadas en el repositorio | Alta (seguridad) |
| 13 | `src/stores/database.js` | `getNombreRs` cacheaba `documents` y mezclaba recetas propias con las de la comunidad según el orden de navegación | Media |
| 14 | `index.html` | Título "Vite + Vue", jQuery y Bootstrap JS por CDN sin usarse | Baja |
| 15 | Varios | Dependencias declaradas y nunca usadas: `lodash`, `@coreui/vue`, `@fortawesome/fontawesome-free`, `vue-upload-component`; `Footer.vue` y `src/json/paises.json` sin usar; `src/style.css` plantilla muerta | Baja |

### 2. Migración de base de datos: Firebase → SQL (SQLite)

Se eliminó por completo la dependencia de Firebase (Firestore, Auth y Storage) y se reemplazó por un backend propio:

- **Base de datos**: SQLite mediante el módulo nativo `node:sqlite` de Node 24 (SQL real, archivo local `server/data/recetas.db`, sin instalar servidor de BD ni compilar módulos nativos).
- **Backend**: Express en `server/` (puerto 3000).
  - `server/db.js` — conexión, esquema y serialización.
  - `server/auth.js` — JWT + middleware `requireAuth`.
  - `server/upload.js` — multer para imágenes (máx. 2 MB, solo imágenes) guardadas en `server/uploads/`.
  - `server/routes/auth.routes.js` — registro, login, sesión (`/api/auth/*`). Contraseñas con hash bcrypt.
  - `server/routes/users.routes.js` — perfil público, edición y borrado de cuenta (`/api/users/*`).
  - `server/routes/recetas.routes.js` — CRUD de recetas, likes y comentarios (`/api/recetas/*`), con verificación de propiedad (solo el autor edita/borra).
- **Esquema relacional**: `users`, `recetas`, `ingredientes`, `likes`, `comentarios` con claves foráneas y `ON DELETE CASCADE` (borrar usuario/receta limpia todo lo relacionado).
- **Frontend**: nuevo cliente HTTP `src/api.js` (fetch + token JWT en localStorage). `src/stores/user.js` y `src/stores/database.js` reescritos contra la API **manteniendo los mismos nombres de acciones**, así las vistas casi no cambiaron. La API devuelve las recetas con la misma forma de documento que usaba Firestore (`name`, `descripcionR`, `imageUrl`, `likes[]`, `comentarios[]`).
- **Archivos eliminados**: `src/firebaseConfig.js`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `.firebaserc`, `.firebase/` y la dependencia `firebase` (recuperables en el historial de git).
- **Autenticación social (Google/Facebook/Microsoft)**: los botones del login ya estaban sin implementar con Firebase; siguen sin implementar (pendiente abajo).

### 3. Correcciones y mejoras aplicadas

- Corregidos todos los errores de la tabla de arriba (guard 404, typo de Perfil, descripción de tarjetas, mensajes, rutas, enlace de copiar).
- **Nueva vista MeGusta**: cuadrícula con las recetas favoritas del usuario; quitar el like la saca de la lista.
- **Nueva página 404** con enlace de regreso.
- **Home rediseñada**: hero de recetas + sección de características, en español.
- **Footer reescrito** con contenido propio (antes era texto copiado de scanfcode.com y no se usaba) e integrado en `App.vue`.
- Likes ahora se calculan con el usuario real (`likes.includes(uid)`), con aviso "Inicia sesión" para visitantes.
- Editar receta ya **no exige** subir imagen nueva (conserva la anterior).
- Imagen y avatar por defecto cuando no hay foto (`logo.png` / `perfil.png`).
- `Blog.vue`: eliminado script muerto que descargaba recetas sin mostrarlas.
- `index.html`: título "Publica Recetas", `lang="es"`, sin CDNs de jQuery/Bootstrap.
- Limpieza de dependencias sin uso y de archivos muertos.
- `.gitignore`: ignora `server/data/` (BD), `server/uploads/` (imágenes) y `.env`.
- **Actualización de dependencias**: Vite 4 → 5, nanoid 4 → 5. Vulnerabilidades de npm: de 25 a 6 (las restantes son transitivas de `ant-design-vue` v3 y herramientas de desarrollo; ver pendientes).

### 4. Verificación realizada

- API probada con curl: registro, login, receta con imagen, like, comentario, lista "me gusta", edición de perfil, rechazo sin token (401), rechazo al borrar receta ajena (403), códigos de error (`auth/wrong-password`, `auth/email-already-in-use`).
- App probada en navegador: login, header con sesión, crear receta desde la UI (acentos/ñ correctos), like, receta completa con autor y comentarios, página MeGusta, Perfil, 404. Sin errores de consola.
- `npm run build` compila sin errores con Vite 5.

### 5. Cómo correr el proyecto (nuevo)

```bash
npm install
npm run dev:full   # backend (3000) + frontend (5173) juntos
# o por separado: npm run server  y  npm run dev
```

### 6. Pendientes / ideas futuras

- [ ] Migrar `ant-design-vue` v3 → v4 (elimina las vulnerabilidades transitivas de lodash; cambio grande).
- [ ] Implementar login social (Google/Facebook/Microsoft) con OAuth propio, o quitar los botones.
- [ ] Implementar "¿Olvidaste tu contraseña?" (hoy el enlace no hace nada).
- [ ] Página FAQ (se quitó el enlace muerto del menú).
- [ ] Blog real (hoy es una tarjeta estática de ejemplo).
- [ ] Comprimir las imágenes de `src/assets` (mision/vision/valores pesan 4–6 MB cada una).
- [ ] Definir `JWT_SECRET` por variable de entorno en producción (hoy usa un valor de desarrollo por defecto).
- [ ] Code-splitting del bundle (aviso de Vite por chunks > 500 kB).

---

## 2026-07-13 — Rediseño del frontend e interfaz moderna

Rediseño integral de la interfaz para que sea más moderna, amigable y profesional, **sin quitar ninguna función existente** y agregando varias nuevas.

### 1. Sistema de diseño (nuevo)

- **`src/assets/styles/main.css`**: hoja de estilos global con *tokens* de diseño (variables CSS) para colores, sombras, radios, tipografía y utilidades. Reemplaza al CSS suelto y a Bootstrap.
- **Tema claro/oscuro** con `data-theme` en `<html>`, conmutable desde el header y persistente en `localStorage` (`src/composables/useTheme.js`). Respeta la preferencia del sistema al primer arranque.
- **Tipografía**: `Fraunces` (títulos) + `Inter` (texto) desde Google Fonts.
- Overrides de Ant Design Vue para alinear inputs, selects y botones con la marca, incluido soporte de modo oscuro.
- Paleta de marca conservada (naranja `#f79f1b` + azul tinta `#242636`).

### 2. Reestructuración de componentes

- **`AppHeader.vue`** (nuevo): navbar *sticky* moderno con logo, navegación, botón de tema, botón "Crear receta", menú de usuario con avatar y **menú hamburguesa responsive** para móvil. Sustituye al `a-menu` de Ant que se veía desalineado.
- **`RecipeCard.vue`** (nuevo): tarjeta de receta reutilizable con dos variantes — `community` (like + comentarios + "Ver receta") y `owner` (copiar/editar/eliminar). La usan Home, Recetas, MisRecetas, MeGusta y Perfil, unificando el diseño. Incluye *fallback* de imagen si la foto no carga.
- **`EmptyState.vue`** y **`RecipeCardSkeleton.vue`** (nuevos): estados vacíos con ícono/CTA y *skeletons* de carga tipo *shimmer*.
- **`App.vue`**: nuevo *shell* (header + main con transición *fade* entre rutas + footer) y *spinner* de carga.
- **`Footer.vue`**: reescrito con CSS propio (grid), sin Bootstrap.

### 3. Vistas rediseñadas (todas)

- **Home**: *hero* con degradado, estadísticas en vivo (nº recetas y likes), sección de recetas destacadas, bloque de características y CTA final.
- **Recetas**: barra de herramientas con **búsqueda** (por nombre e ingrediente), **filtro por categoría** (chips) y **orden** (recientes / populares / A-Z), grid con *skeletons* y estado vacío.
- **RecetaCompleta**: cabecera con categoría y autor, imagen grande, **barra de metadatos** (tiempo, porciones, dificultad), *aside* pegajoso con ingredientes y acciones, **botón compartir** (Web Share API o copiar enlace) y sección de comentarios rediseñada.
- **MisRecetas**: formulario de creación **colapsable**, grid de tarjetas *owner*.
- **Perfil**: cabecera con avatar y **estadísticas** (recetas, me gusta recibidos), edición colapsable y grid con las publicaciones del usuario.
- **MeGusta**: grid con `RecipeCard` reutilizado.
- **Login / Register**: tarjetas centradas modernas (sin los círculos animados), con botones sociales estilizados.
- **Blog**: página de artículos de ejemplo con diseño de tarjetas ("Próximamente").
- **404**: rediseñada acorde al sistema de diseño.

### 4. Funciones nuevas

- **Metadatos de receta**: categoría, tiempo (min), porciones y dificultad. Se capturan al crear/editar y se muestran como *badges* en tarjetas y detalle.
- **Modo oscuro** conmutable y persistente.
- **Búsqueda avanzada, filtro por categoría y ordenamiento** en la comunidad.
- **Estadísticas de perfil** (recetas publicadas y likes recibidos).
- **Compartir receta** (Web Share API / portapapeles).
- **Vista previa de imagen** al subir foto de receta o de perfil.
- **Estados vacíos y skeletons** de carga en todas las listas.
- **Interfaz totalmente responsive** con menú móvil.

### 5. Backend ampliado

- Migración de esquema (`ALTER TABLE`) para las columnas `categoria`, `tiempo_min`, `porciones`, `dificultad` en `recetas` (compatible con BD existentes).
- `POST`/`PUT /api/recetas` aceptan los nuevos campos; el `PUT` solo actualiza los que se envían (conserva el resto).
- `GET /api/users/:id` ahora incluye `stats` (nº de recetas y likes recibidos).

### 6. Limpieza

- Eliminado Bootstrap (CSS y dependencia): el bundle CSS bajó de ~852 kB a ~634 kB.
- Eliminado `src/style.css` (plantilla muerta de Vite).

### 7. Verificación realizada

- Backend probado con curl: creación con metadatos, `PUT` que preserva campos no enviados, `stats` de perfil.
- App probada en navegador (Chrome del preview): tema claro y oscuro, creación de receta desde la UI con metadatos (tiempo/porciones/ingredientes se guardan y se muestran como *badges*), categoría/dificultad, detalle con barra de metadatos e ingredientes, perfil con estadísticas y grid, y **vista móvil con menú hamburguesa**. Sin errores en consola (en carga limpia).
- `npm run build` compila sin errores con Vite 5.
- Nota: durante la sesión el HMR de Vite quedó en mal estado tras editar muchos archivos (error transitorio "Cannot access 'RecetaCompleta' before initialization"); se resuelve con recarga completa y no ocurre en el *build* de producción.

---

## 2026-07-13 — Mejoras de seguridad y funcionalidad (1, 2, 5, 6, 7)

Implementación de 5 de las mejoras propuestas. Dependencias nuevas: `dotenv`, `express-rate-limit`, `sharp`.

### #1 — Secretos en variables de entorno
- `JWT_SECRET` ahora se lee de `process.env` ([server/auth.js](server/auth.js)); en `NODE_ENV=production` es **obligatorio** (el servidor no arranca si falta). En desarrollo usa un valor por defecto para no bloquear.
- `server/index.js` carga `dotenv/config` como primer import y usa `PORT` del entorno.
- Añadido `.env.example` (el `.env` real ya está en `.gitignore`).

### #2 — Rate limiting en autenticación
- `express-rate-limit` en `/api/auth/login` y `/register`: máx. 10 intentos por IP cada 15 min → responde `429 auth/too-many-requests`. Frena ataques de fuerza bruta. Verificado con curl (401×9, luego 429).

### #5 — Paginación y filtrado en el servidor
- `GET /api/recetas` acepta `page`, `limit`, `q` (nombre o ingrediente), `categoria`, `user`, `orden` (recientes/populares/nombre) y devuelve `{ recetas, total, page, limit, totalPages }`. La búsqueda y el orden ahora son SQL, no en el cliente.
- Nuevo `GET /api/stats` (recetas/likes/usuarios) para la portada.
- Frontend: [Recetas.vue](src/views/Recetas.vue) usa búsqueda con *debounce*, filtro por categoría y botón **"Cargar más"** (append). [Home.vue](src/views/Home.vue) usa `/api/stats` y solo pide 3 recetas destacadas.

### #6 — Editar/eliminar comentarios y perfil público
- Rutas nuevas: `PUT` y `DELETE /api/recetas/:id/comentarios/:cid`. Editar solo lo hace el autor; eliminar lo puede hacer el autor **o el dueño de la receta**. Verificado: 200 propio, 403 ajeno, 200 al borrar como dueño de la receta.
- Nueva vista pública [UsuarioPerfil.vue](src/views/UsuarioPerfil.vue) en `/usuario/:id` con avatar, biografía, estadísticas y las recetas del cocinero. El nombre/avatar del autor (en la receta y en los comentarios) enlaza a este perfil.
- En [RecetaCompleta.vue](src/views/RecetaCompleta.vue) cada comentario propio muestra "Editar" (con editor en línea) y "Eliminar".

### #7 — Optimización de imágenes
- `multer` pasó a `memoryStorage` y se añadió el middleware `optimizeUpload` con **sharp** ([server/upload.js](server/upload.js)): redimensiona a máx. 1200px, respeta EXIF y convierte a **WebP** (calidad 80). Aplica a recetas y foto de perfil. Verificado: una imagen 2000×1500 JPG quedó en 1200×900 WebP de ~2 KB.

### Verificación
- Backend probado con curl: stats, paginación (`total/totalPages`), búsqueda por nombre e ingrediente, filtro por categoría, optimización a WebP, CRUD de comentarios con permisos (403/200) y rate limiting (429).
- Navegador: filtro por categoría server-side, perfil público del cocinero, enlaces de autor, y controles Editar/Eliminar + editor en línea en comentarios. Sin errores de consola.
- `npm run build` compila sin errores.

### Pendientes que quedan (de la lista original)
- [ ] Login social real (Google/Facebook/Microsoft) o quitar los botones.
- [ ] Recuperación de contraseña + verificación de email.
- [ ] Suite de pruebas (Vitest + Supertest).
- [ ] Migrar `ant-design-vue` v3 → v4 y code-splitting.
- [ ] Despliegue (Docker + servir el build).

---

## 2026-07-13 — Limpieza del repositorio y de la autoría de commits

- **Assets eliminados** (restos de la plantilla original, sin referencias): `src/assets/vue.svg`, `src/assets/logo.jpg`, `src/assets/logoIncio1.svg`.
- **Ignorada** la carpeta de tooling `.claude/` en `.gitignore`.
- **Autoría de los commits**: se reescribieron los mensajes de los dos commits nuevos para quitar el trailer `Co-Authored-By`, de modo que en GitHub aparezcan **solo** bajo la cuenta del usuario (luis3698). El autor/committer ya era el suyo; solo se removió esa línea. A partir de ahora los commits de este proyecto no llevan coautoría.
- La rama de trabajo `feat/sql-rediseno-y-mejoras` se fusionó a `main` (fast-forward) y se eliminó.
- Nota sobre GitHub: la lista real de *Contributors* (Insights) quedó solo con luis3698; el contador de la portada es un caché que se actualiza solo con el tiempo.

---
