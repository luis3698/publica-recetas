<template>
  <div class="container page">
    <router-link to="/recetas" class="back-link">← Volver a recetas</router-link>

    <div v-if="loading" class="card profile-hero">
      <div class="skeleton" style="width:108px;height:108px;border-radius:50%"></div>
      <div style="flex:1">
        <div class="skeleton" style="width:180px;height:26px;margin-bottom:10px"></div>
        <div class="skeleton" style="width:260px;height:16px"></div>
      </div>
    </div>

    <template v-else-if="usuario">
      <!-- Cabecera del cocinero -->
      <section class="profile-hero card">
        <img :src="usuario.photoUrl || defaultAvatar" alt="Foto de perfil" class="profile-avatar" @error="onImgError" />
        <div class="profile-info">
          <span class="eyebrow">Cocinero de la comunidad</span>
          <h1>{{ usuario.displayName || 'Sin nombre' }}</h1>
          <p v-if="usuario.biografia" class="bio">{{ usuario.biografia }}</p>
          <p v-else class="bio text-muted">Este cocinero aún no escribió una biografía.</p>
        </div>
        <div class="profile-stats">
          <div class="stat"><strong>{{ usuario.stats?.recetasCount ?? 0 }}</strong><span>recetas</span></div>
          <div class="stat"><strong>{{ usuario.stats?.likesRecibidos ?? 0 }}</strong><span>me gusta</span></div>
        </div>
      </section>

      <!-- Recetas del cocinero -->
      <div class="section-head">
        <h2>Recetas de {{ usuario.displayName || 'este cocinero' }}</h2>
      </div>

      <div v-if="databaseStore.documents.length" class="recipe-grid">
        <RecipeCard v-for="r in databaseStore.documents" :key="r.id" :recipe="r" @toggle-like="handleLike" />
      </div>
      <EmptyState v-else icon="🍽️" title="Sin recetas todavía"
        message="Este cocinero aún no ha publicado recetas." />
    </template>

    <EmptyState v-else icon="🙁" title="Usuario no encontrado"
      message="No pudimos encontrar este perfil.">
      <router-link to="/recetas" class="btn btn-primary">Ver recetas</router-link>
    </EmptyState>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { useDatabaseStore } from '../stores/database';
import { useUserStore } from '../stores/user';
import defaultAvatar from '../assets/perfil.png';
import RecipeCard from '../components/RecipeCard.vue';
import EmptyState from '../components/EmptyState.vue';

const props = defineProps(['id']);
const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const router = useRouter();

const usuario = ref(null);
const loading = ref(true);

const cargar = async (id) => {
  loading.value = true;
  usuario.value = null;
  try {
    usuario.value = await databaseStore.getUserById(id);
    await databaseStore.getUserRecetas(id);
  } catch {
    usuario.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(() => cargar(props.id));
// Si se navega de un perfil a otro sin desmontar la vista
watch(() => props.id, (id) => cargar(id));

const onImgError = (e) => { if (e.target.src !== defaultAvatar) e.target.src = defaultAvatar; };

const handleLike = async (id) => {
  if (!userStore.userData) {
    message.info('Inicia sesión para dar me gusta');
    return router.push('/login');
  }
  await databaseStore.toggleLike(id);
};
</script>

<style scoped>
.back-link { color: var(--text-muted); font-weight: 500; font-size: .9rem; display: inline-block; margin-bottom: 18px; }
.back-link:hover { color: var(--brand-700); }

.profile-hero {
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 28px;
  margin-bottom: 28px;
}
.profile-avatar {
  width: 108px; height: 108px; border-radius: 50%; object-fit: cover;
  border: 4px solid var(--surface); box-shadow: var(--shadow-md);
  background: var(--surface-2); flex-shrink: 0;
}
.profile-info { flex: 1; min-width: 0; }
.profile-info h1 { font-size: 1.9rem; margin: 6px 0; }
.bio { margin: 0; color: var(--text-muted); max-width: 60ch; }

.profile-stats { display: flex; gap: 16px; }
.stat { text-align: center; padding: 10px 18px; background: var(--surface-2); border-radius: var(--radius); }
.stat strong { display: block; font-family: var(--font-display); font-size: 1.7rem; color: var(--brand-700); }
:root[data-theme='dark'] .stat strong { color: var(--brand); }
.stat span { font-size: .78rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: .06em; }

.section-head h2 { font-size: 1.5rem; }

@media (max-width: 720px) {
  .profile-hero { flex-direction: column; text-align: center; }
}
</style>
