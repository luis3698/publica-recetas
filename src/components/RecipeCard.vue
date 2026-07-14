<template>
  <article class="recipe-card card">
    <router-link :to="{ name: 'recetaCompleta', params: { id: recipe.id } }" class="card-image">
      <img :src="recipe.imageUrl || defaultImage" :alt="recipe.name" loading="lazy" @error="onImgError" />
      <span v-if="recipe.categoria" class="badge-float">{{ recipe.categoria }}</span>
    </router-link>

    <div class="card-body">
      <router-link :to="{ name: 'recetaCompleta', params: { id: recipe.id } }" class="card-title-link">
        <h3 class="card-title clamp-2">{{ recipe.name }}</h3>
      </router-link>

      <p class="card-desc clamp-2">{{ recipe.descripcionR || 'Sin descripción.' }}</p>

      <!-- Metadatos -->
      <div v-if="hasMeta" class="meta-row">
        <span v-if="recipe.tiempoMin" class="meta"><ClockCircleOutlined /> {{ recipe.tiempoMin }} min</span>
        <span v-if="recipe.porciones" class="meta"><TeamOutlined /> {{ recipe.porciones }} pers.</span>
        <span v-if="recipe.dificultad" class="meta"><BarChartOutlined /> {{ recipe.dificultad }}</span>
      </div>
    </div>

    <!-- Pie: comunidad -->
    <footer v-if="variant === 'community'" class="card-foot">
      <button class="like-btn" :class="{ liked: isLiked }" @click="$emit('toggle-like', recipe.id)">
        <HeartFilled v-if="isLiked" />
        <HeartOutlined v-else />
        <span>{{ likeCount }}</span>
      </button>
      <span class="comment-count"><MessageOutlined /> {{ commentCount }}</span>
      <router-link :to="{ name: 'recetaCompleta', params: { id: recipe.id } }" class="btn btn-ghost btn-sm ver-mas">
        Ver receta
      </router-link>
    </footer>

    <!-- Pie: propietario -->
    <footer v-else class="card-foot owner-foot">
      <span class="like-static"><HeartFilled /> {{ likeCount }}</span>
      <div class="owner-actions">
        <button class="icon-btn btn-mini" title="Copiar enlace" @click="$emit('copy', recipe)">
          <CopyOutlined />
        </button>
        <button class="icon-btn btn-mini" title="Editar" @click="$emit('edit', recipe.id)">
          <EditOutlined />
        </button>
        <a-popconfirm title="¿Eliminar esta receta?" ok-text="Sí" cancel-text="No" @confirm="$emit('delete', recipe.id)">
          <button class="icon-btn btn-mini danger" title="Eliminar" :disabled="loading">
            <DeleteOutlined />
          </button>
        </a-popconfirm>
      </div>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue';
import { useUserStore } from '../stores/user';
import defaultImage from '../assets/logo.png';
import {
  HeartOutlined, HeartFilled, MessageOutlined, ClockCircleOutlined,
  TeamOutlined, BarChartOutlined, EditOutlined, DeleteOutlined, CopyOutlined,
} from '@ant-design/icons-vue';

const props = defineProps({
  recipe: { type: Object, required: true },
  variant: { type: String, default: 'community' }, // 'community' | 'owner'
  loading: { type: Boolean, default: false },
});

defineEmits(['toggle-like', 'edit', 'delete', 'copy']);

const userStore = useUserStore();

const likeCount = computed(() => (props.recipe.likes || []).length);
const commentCount = computed(() => (props.recipe.comentarios || []).length);
const hasMeta = computed(() =>
  props.recipe.tiempoMin || props.recipe.porciones || props.recipe.dificultad
);
const isLiked = computed(() =>
  !!userStore.userData && (props.recipe.likes || []).includes(userStore.userData.uid)
);

// Si la imagen guardada no carga, usa la imagen por defecto
const onImgError = (e) => {
  if (e.target.src !== defaultImage) e.target.src = defaultImage;
};
</script>

<style scoped>
.recipe-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: transform var(--t), box-shadow var(--t), border-color var(--t);
}
.recipe-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
  border-color: var(--border-strong);
}

.card-image {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--surface-2);
}
.card-image img {
  width: 100%; height: 100%;
  object-fit: cover;
  transition: transform var(--t);
}
.recipe-card:hover .card-image img { transform: scale(1.06); }

.card-body { padding: 16px 16px 6px; flex: 1; }
.card-title-link { display: block; }
.card-title { font-size: 1.16rem; margin: 0 0 6px; transition: color var(--t-fast); }
.card-title-link:hover .card-title { color: var(--brand-700); }
:root[data-theme='dark'] .card-title-link:hover .card-title { color: var(--brand); }
.card-desc { color: var(--text-muted); font-size: .92rem; margin: 0 0 12px; min-height: 2.6em; }

.meta-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }
.meta {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: .78rem; color: var(--text-muted);
  background: var(--surface-2);
  padding: 4px 10px; border-radius: var(--radius-pill);
}

.card-foot {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 16px 16px;
}
.like-btn {
  display: inline-flex; align-items: center; gap: 6px;
  background: none; border: none; cursor: pointer;
  color: var(--text-muted); font-weight: 600; font-size: .92rem;
  padding: 6px 4px;
  transition: color var(--t-fast), transform var(--t-fast);
}
.like-btn:hover { color: var(--like); transform: scale(1.05); }
.like-btn.liked { color: var(--like); }
.comment-count { display: inline-flex; align-items: center; gap: 5px; color: var(--text-soft); font-size: .88rem; }
.ver-mas { margin-left: auto; }

.owner-foot { justify-content: space-between; }
.like-static { display: inline-flex; align-items: center; gap: 6px; color: var(--like); font-weight: 600; font-size: .9rem; }
.owner-actions { display: flex; gap: 8px; }
.btn-mini { width: 36px; height: 36px; }
.btn-mini.danger { color: var(--danger); border-color: var(--danger); }
.btn-mini.danger:hover { background: var(--danger); color: #fff; }
</style>
