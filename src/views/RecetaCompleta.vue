<template>
  <div class="container page">
    <div v-if="loading" class="detail-loading">
      <div class="skeleton sk-hero"></div>
    </div>

    <article v-else class="detail">
      <router-link to="/recetas" class="back-link">← Volver a recetas</router-link>

      <!-- Cabecera -->
      <header class="detail-head">
        <span v-if="receta.categoria" class="chip chip-brand">{{ receta.categoria }}</span>
        <h1>{{ receta.name }}</h1>

        <router-link v-if="receta.createdBy" :to="{ name: 'usuarioPerfil', params: { id: receta.user } }" class="author">
          <img :src="receta.createdBy.photoUrl || defaultAvatar" alt="Autor" class="author-avatar" />
          <div>
            <span class="author-name">{{ receta.createdBy.displayName }}</span>
            <span class="author-meta">{{ formatDate(receta.createdAt) }}</span>
          </div>
        </router-link>
      </header>

      <!-- Imagen -->
      <div class="detail-image">
        <img :src="receta.imageUrl || defaultImage" :alt="receta.name" @error="onImgError" />
      </div>

      <!-- Metadatos -->
      <div v-if="hasMeta" class="meta-bar">
        <div v-if="receta.tiempoMin" class="meta-item">
          <ClockCircleOutlined /><span>{{ receta.tiempoMin }} min</span>
        </div>
        <div v-if="receta.porciones" class="meta-item">
          <TeamOutlined /><span>{{ receta.porciones }} porciones</span>
        </div>
        <div v-if="receta.dificultad" class="meta-item">
          <BarChartOutlined /><span>{{ receta.dificultad }}</span>
        </div>
      </div>

      <div class="detail-body">
        <div class="detail-main">
          <h2>Preparación</h2>
          <p class="descripcion">{{ receta.descripcionR || 'Sin descripción.' }}</p>

          <!-- Comentarios -->
          <section class="comments">
            <h2>Comentarios <span class="count">{{ (receta.comentarios || []).length }}</span></h2>

            <div v-if="userStore.userData" class="comment-form">
              <img :src="userStore.userData.photoUrl || defaultAvatar" alt="Tú" class="mini-avatar" />
              <div class="comment-input-wrap">
                <textarea v-model="nuevoComentario" placeholder="Comparte tu opinión…" rows="2"></textarea>
                <button class="btn btn-primary btn-sm" :disabled="!nuevoComentario.trim()" @click="agregarComentario">
                  Comentar
                </button>
              </div>
            </div>
            <div v-else class="comment-login">
              <router-link to="/login" class="btn btn-ghost btn-sm">Inicia sesión para comentar</router-link>
            </div>

            <div v-if="(receta.comentarios || []).length" class="comment-list">
              <div v-for="(c, i) in receta.comentarios" :key="c.id ?? i" class="comment">
                <router-link :to="{ name: 'usuarioPerfil', params: { id: c.usuario.userId } }">
                  <img :src="c.usuario.photoUrl || defaultAvatar" alt="Usuario" class="mini-avatar" />
                </router-link>
                <div class="comment-body">
                  <div class="comment-top">
                    <router-link :to="{ name: 'usuarioPerfil', params: { id: c.usuario.userId } }" class="comment-user">
                      {{ c.usuario.displayName }}
                    </router-link>
                    <div v-if="puedeGestionar(c)" class="comment-actions">
                      <button v-if="esAutor(c)" class="link-btn" @click="empezarEdicion(c)">Editar</button>
                      <button class="link-btn danger" @click="borrarComentario(c)">Eliminar</button>
                    </div>
                  </div>

                  <div v-if="editandoId === c.id" class="comment-edit">
                    <textarea v-model="textoEdicion" rows="2"></textarea>
                    <div class="comment-edit-actions">
                      <button class="btn btn-primary btn-sm" :disabled="!textoEdicion.trim()" @click="guardarEdicion(c)">Guardar</button>
                      <button class="btn btn-ghost btn-sm" @click="cancelarEdicion">Cancelar</button>
                    </div>
                  </div>
                  <p v-else class="comment-text">{{ c.texto }}</p>
                </div>
              </div>
            </div>
            <p v-else class="no-comments">Todavía no hay comentarios. ¡Sé el primero!</p>
          </section>
        </div>

        <!-- Aside: ingredientes + acciones -->
        <aside class="detail-aside">
          <div class="aside-card card">
            <div class="aside-actions">
              <button class="like-big" :class="{ liked: isLiked }" @click="toggleLike">
                <HeartFilled v-if="isLiked" /><HeartOutlined v-else />
                <span>{{ (receta.likes || []).length }}</span>
              </button>
              <button class="icon-btn" title="Copiar enlace" @click="compartir"><ShareAltOutlined /></button>
            </div>

            <h3>Ingredientes</h3>
            <ul v-if="(receta.ingredientes || []).length" class="ingredient-list">
              <li v-for="(ing, i) in receta.ingredientes" :key="i">
                <span class="dot"></span>{{ ing }}
              </li>
            </ul>
            <p v-else class="text-muted">No se especificaron ingredientes.</p>
          </div>
        </aside>
      </div>
    </article>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { useDatabaseStore } from '../stores/database';
import { useUserStore } from '../stores/user';
import defaultAvatar from '../assets/perfil.png';
import defaultImage from '../assets/logo.png';
import {
  HeartOutlined, HeartFilled, ClockCircleOutlined, TeamOutlined,
  BarChartOutlined, ShareAltOutlined,
} from '@ant-design/icons-vue';

const props = defineProps(['id']);
const receta = ref({});
const loading = ref(true);
const nuevoComentario = ref('');
const editandoId = ref(null);
const textoEdicion = ref('');
const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const router = useRouter();

const isLiked = computed(() =>
  !!userStore.userData && (receta.value.likes || []).includes(userStore.userData.uid)
);
const hasMeta = computed(() =>
  receta.value.tiempoMin || receta.value.porciones || receta.value.dificultad
);

const formatDate = (str) => {
  if (!str) return '';
  const d = new Date(str.replace(' ', 'T'));
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
};

onMounted(async () => {
  try {
    const data = await databaseStore.getNombreR(props.id);
    if (!data) {
      message.error('No se encontró la receta');
      return router.push('/recetas');
    }
    receta.value = { comentarios: [], likes: [], ...data };
    if (receta.value.user) {
      receta.value.createdBy = await databaseStore.getUserById(receta.value.user);
    }
  } catch (error) {
    console.error('Error al cargar la receta:', error);
  } finally {
    loading.value = false;
  }
});

const requireLogin = () => {
  if (!userStore.userData) {
    message.info('Inicia sesión para interactuar con las recetas');
    router.push('/login');
    return false;
  }
  return true;
};

const toggleLike = async () => {
  if (!requireLogin()) return;
  const result = await databaseStore.toggleLike(props.id);
  if (result && result.likes) receta.value.likes = result.likes;
};

const agregarComentario = async () => {
  if (!requireLogin()) return;
  if (nuevoComentario.value.trim() === '') return;

  const result = await databaseStore.addComment(props.id, nuevoComentario.value.trim());
  if (typeof result === 'object' && result !== null) {
    receta.value.comentarios.push(result);
    nuevoComentario.value = '';
  } else {
    message.error('No se pudo agregar el comentario');
  }
};

// --- Gestión de comentarios ---
const esAutor = (c) => userStore.userData && c.usuario.userId === userStore.userData.uid;
// El autor del comentario o el dueño de la receta pueden gestionar (eliminar)
const puedeGestionar = (c) =>
  esAutor(c) || (userStore.userData && receta.value.user === userStore.userData.uid);

const empezarEdicion = (c) => {
  editandoId.value = c.id;
  textoEdicion.value = c.texto;
};
const cancelarEdicion = () => {
  editandoId.value = null;
  textoEdicion.value = '';
};
const guardarEdicion = async (c) => {
  const texto = textoEdicion.value.trim();
  if (!texto) return;
  const result = await databaseStore.editComment(props.id, c.id, texto);
  if (typeof result === 'object' && result !== null) {
    const i = receta.value.comentarios.findIndex((x) => x.id === c.id);
    if (i !== -1) receta.value.comentarios[i] = { ...receta.value.comentarios[i], texto: result.texto };
    cancelarEdicion();
    message.success('Comentario actualizado');
  } else {
    message.error('No se pudo editar el comentario');
  }
};
const borrarComentario = async (c) => {
  const result = await databaseStore.deleteComment(props.id, c.id);
  if (result === true) {
    receta.value.comentarios = receta.value.comentarios.filter((x) => x.id !== c.id);
    message.success('Comentario eliminado');
  } else {
    message.error('No se pudo eliminar el comentario');
  }
};

const onImgError = (e) => {
  if (e.target.src !== defaultImage) e.target.src = defaultImage;
};

const compartir = async () => {
  const url = `${window.location.origin}/receta/${props.id}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: receta.value.name, url });
    } else {
      await navigator.clipboard.writeText(url);
      message.success('Enlace copiado al portapapeles');
    }
  } catch {
    /* el usuario canceló el diálogo de compartir */
  }
};
</script>

<style scoped>
.detail { max-width: 980px; margin: 0 auto; }
.back-link { color: var(--text-muted); font-weight: 500; font-size: .9rem; display: inline-block; margin-bottom: 18px; }
.back-link:hover { color: var(--brand-700); }

.detail-head { margin-bottom: 20px; }
.detail-head h1 { font-size: clamp(1.9rem, 4vw, 2.9rem); margin: 12px 0 16px; }
.author { display: inline-flex; align-items: center; gap: 12px; transition: opacity var(--t-fast); }
.author:hover { opacity: .8; }
.author:hover .author-name { color: var(--brand-700); }
:root[data-theme='dark'] .author:hover .author-name { color: var(--brand); }
.author-avatar { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; background: var(--surface-2); }
.author-name { display: block; font-weight: 600; transition: color var(--t-fast); }
.author-meta { display: block; font-size: .84rem; color: var(--text-soft); }

.detail-image {
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  margin-bottom: 20px;
  aspect-ratio: 16 / 9;
  background: var(--surface-2);
}
.detail-image img { width: 100%; height: 100%; object-fit: cover; }

.meta-bar {
  display: flex; flex-wrap: wrap; gap: 12px;
  padding: 14px 18px; margin-bottom: 28px;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius);
}
.meta-item { display: inline-flex; align-items: center; gap: 8px; color: var(--text); font-weight: 500; font-size: .92rem; }
.meta-item :deep(svg) { color: var(--brand-700); }
:root[data-theme='dark'] .meta-item :deep(svg) { color: var(--brand); }
.meta-item + .meta-item { padding-left: 12px; border-left: 1px solid var(--border); }

.detail-body { display: grid; grid-template-columns: 1fr 300px; gap: 28px; }
.detail-main h2 { font-size: 1.5rem; margin: 8px 0 14px; }
.descripcion { color: var(--text); line-height: 1.8; white-space: pre-wrap; margin-bottom: 36px; }

/* Comentarios */
.comments h2 .count {
  font-family: var(--font-sans); font-size: .95rem; color: var(--on-brand);
  background: var(--brand); padding: 1px 10px; border-radius: 999px; vertical-align: middle;
}
.comment-form { display: flex; gap: 12px; margin: 16px 0 24px; }
.comment-input-wrap { flex: 1; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
.comment-input-wrap textarea {
  width: 100%; padding: 12px 14px; border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong); background: var(--surface); color: var(--text);
  font-family: inherit; font-size: .94rem; resize: vertical; outline: none;
}
.comment-input-wrap textarea:focus { border-color: var(--brand); box-shadow: var(--ring); }
.comment-login { margin: 16px 0 24px; }

.mini-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; background: var(--surface-2); flex-shrink: 0; }
.comment-list { display: flex; flex-direction: column; gap: 18px; }
.comment { display: flex; gap: 12px; }
.comment-body { flex: 1; min-width: 0; }
.comment-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.comment-user { font-weight: 600; font-size: .92rem; color: var(--text); transition: color var(--t-fast); }
.comment-user:hover { color: var(--brand-700); }
:root[data-theme='dark'] .comment-user:hover { color: var(--brand); }
.comment-text { margin: 2px 0 0; color: var(--text-muted); }
.no-comments { color: var(--text-soft); }

.comment-actions { display: flex; gap: 10px; }
.link-btn {
  background: none; border: none; cursor: pointer; padding: 0;
  color: var(--text-soft); font-size: .82rem; font-weight: 500;
  transition: color var(--t-fast);
}
.link-btn:hover { color: var(--brand-700); }
:root[data-theme='dark'] .link-btn:hover { color: var(--brand); }
.link-btn.danger:hover { color: var(--danger); }
.comment-edit { margin-top: 8px; }
.comment-edit textarea {
  width: 100%; padding: 10px 12px; border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong); background: var(--surface); color: var(--text);
  font-family: inherit; font-size: .92rem; resize: vertical; outline: none;
}
.comment-edit textarea:focus { border-color: var(--brand); box-shadow: var(--ring); }
.comment-edit-actions { display: flex; gap: 8px; margin-top: 8px; }

/* Aside */
.detail-aside { position: relative; }
.aside-card { padding: 20px; position: sticky; top: calc(var(--header-h) + 20px); }
.aside-actions { display: flex; gap: 10px; margin-bottom: 18px; }
.like-big {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px; border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong); background: var(--surface);
  color: var(--text); font-weight: 600; cursor: pointer;
  transition: all var(--t-fast);
}
.like-big:hover { border-color: var(--like); color: var(--like); }
.like-big.liked { background: var(--like); border-color: transparent; color: #fff; }
.aside-card h3 { font-size: 1.15rem; margin-bottom: 12px; }
.ingredient-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
.ingredient-list li { display: flex; align-items: center; gap: 10px; color: var(--text); font-size: .94rem; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--brand); flex-shrink: 0; }

.sk-hero { height: 420px; border-radius: var(--radius-lg); }

@media (max-width: 820px) {
  .detail-body { grid-template-columns: 1fr; }
  .aside-card { position: static; }
}
</style>
