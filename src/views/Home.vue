<template>
  <div>
    <!-- Hero -->
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-copy">
          <span class="eyebrow">Comunidad de cocina</span>
          <h1 class="hero-title">Las mejores recetas nacen al <span>compartirlas</span></h1>
          <p class="hero-sub">
            Descubre platillos de otros cocineros, publica los tuyos con foto e ingredientes,
            guarda tus favoritos y deja tu opinión. Todo en un solo lugar.
          </p>
          <div class="hero-cta">
            <router-link to="/recetas" class="btn btn-primary">Explorar recetas</router-link>
            <router-link v-if="!userStore.userData" to="/register" class="btn btn-ghost">Crear cuenta gratis</router-link>
            <router-link v-else to="/MisRecetas" class="btn btn-ghost">Publicar receta</router-link>
          </div>
          <div class="hero-stats">
            <div><strong>{{ stats.recetas }}</strong><span>recetas</span></div>
            <div><strong>{{ stats.likes }}</strong><span>me gusta</span></div>
            <div><strong>∞</strong><span>por cocinar</span></div>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="art-emoji e1">🍜</div>
          <div class="art-emoji e2">🥗</div>
          <div class="art-emoji e3">🍰</div>
          <div class="art-emoji e4">🌮</div>
        </div>
      </div>
    </section>

    <!-- Recetas destacadas -->
    <section class="container page">
      <div class="section-head">
        <div>
          <span class="eyebrow">Recién publicadas</span>
          <h1>Recetas destacadas</h1>
        </div>
        <router-link to="/recetas" class="btn btn-ghost btn-sm">Ver todas →</router-link>
      </div>

      <div v-if="databaseStore.loadingDoc" class="recipe-grid">
        <RecipeCardSkeleton v-for="n in 3" :key="n" />
      </div>
      <div v-else-if="destacadas.length" class="recipe-grid">
        <RecipeCard
          v-for="recipe in destacadas"
          :key="recipe.id"
          :recipe="recipe"
          @toggle-like="handleLike"
        />
      </div>
      <EmptyState v-else icon="🍳" title="Aún no hay recetas"
        message="Sé el primero en publicar una receta para la comunidad.">
        <router-link to="/MisRecetas" class="btn btn-primary">Publicar la primera</router-link>
      </EmptyState>
    </section>

    <!-- Características -->
    <section class="features-band">
      <div class="container">
        <div class="features">
          <div class="feature card">
            <span class="feature-icon">📝</span>
            <h3>Crea con detalle</h3>
            <p>Publica tus recetas con foto, categoría, tiempo, porciones, dificultad e ingredientes.</p>
          </div>
          <div class="feature card">
            <span class="feature-icon">❤️</span>
            <h3>Guarda favoritas</h3>
            <p>Da me gusta a lo que te inspire y encuéntralo siempre en tu sección "Me gusta".</p>
          </div>
          <div class="feature card">
            <span class="feature-icon">💬</span>
            <h3>Comenta y conecta</h3>
            <p>Deja tu opinión, comparte el enlace y descubre a los cocineros de la comunidad.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA final -->
    <section class="container">
      <div class="cta-band">
        <h2>¿Listo para compartir tu receta favorita?</h2>
        <p>Únete a la comunidad y publica tu primer platillo en minutos.</p>
        <router-link :to="userStore.userData ? '/MisRecetas' : '/register'" class="btn btn-primary">
          {{ userStore.userData ? 'Publicar receta' : 'Empezar ahora' }}
        </router-link>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, onMounted } from 'vue';
import { useDatabaseStore } from '../stores/database';
import { useUserStore } from '../stores/user';
import { message } from 'ant-design-vue';
import { useRouter } from 'vue-router';
import RecipeCard from '../components/RecipeCard.vue';
import RecipeCardSkeleton from '../components/RecipeCardSkeleton.vue';
import EmptyState from '../components/EmptyState.vue';

const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const router = useRouter();

const stats = reactive({ recetas: 0, likes: 0 });

// Solo las 3 recetas más recientes para "destacadas"
databaseStore.getAllNombreRs({ limit: 3, orden: 'recientes' });
const destacadas = computed(() => databaseStore.documents.slice(0, 3));

onMounted(async () => {
  const s = await databaseStore.getStats();
  stats.recetas = s.recetas;
  stats.likes = s.likes;
});

const handleLike = async (id) => {
  if (!userStore.userData) {
    message.info('Inicia sesión para dar me gusta');
    return router.push('/login');
  }
  await databaseStore.toggleLike(id);
};
</script>

<style scoped>
/* Hero */
.hero {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(900px 500px at 15% 0%, var(--brand-soft) 0%, transparent 60%),
    var(--surface);
  border-bottom: 1px solid var(--border);
}
.hero-inner {
  display: grid;
  grid-template-columns: 1.15fr .85fr;
  align-items: center;
  gap: 30px;
  padding: 70px 20px 76px;
}
.hero-title {
  font-size: clamp(2.2rem, 5vw, 3.7rem);
  line-height: 1.05;
  margin-bottom: 18px;
}
.hero-title span { color: var(--brand-700); }
:root[data-theme='dark'] .hero-title span { color: var(--brand); }
.hero-sub { font-size: 1.12rem; color: var(--text-muted); max-width: 520px; margin-bottom: 26px; }
.hero-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 32px; }
.hero-stats { display: flex; gap: 34px; }
.hero-stats div { display: flex; flex-direction: column; }
.hero-stats strong { font-family: var(--font-display); font-size: 1.9rem; color: var(--text); }
.hero-stats span { font-size: .82rem; color: var(--text-soft); text-transform: uppercase; letter-spacing: .08em; }

.hero-art { position: relative; height: 320px; }
.art-emoji {
  position: absolute;
  font-size: 5rem;
  filter: drop-shadow(0 12px 24px rgba(0,0,0,.18));
  animation: float 6s ease-in-out infinite;
}
.art-emoji.e1 { top: 6%; left: 30%; font-size: 7rem; }
.art-emoji.e2 { top: 40%; right: 8%; animation-delay: 1.2s; }
.art-emoji.e3 { bottom: 6%; left: 12%; animation-delay: .6s; }
.art-emoji.e4 { top: 12%; right: 26%; font-size: 3.6rem; animation-delay: 1.8s; }
@keyframes float { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-16px) rotate(4deg); } }

/* Características */
.features-band { padding: 20px 0 10px; }
.features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.feature { padding: 28px 24px; }
.feature-icon { font-size: 2.4rem; display: block; margin-bottom: 12px; }
.feature h3 { font-size: 1.25rem; margin-bottom: 8px; }
.feature p { color: var(--text-muted); margin: 0; font-size: .94rem; }

/* CTA */
.cta-band {
  text-align: center;
  padding: 54px 24px;
  margin: 40px 0 20px;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--ink) 0%, var(--ink-2) 100%);
  color: #fff;
}
.cta-band h2 { color: #fff; font-size: clamp(1.5rem, 3vw, 2.2rem); }
.cta-band p { color: #b9bccb; margin-bottom: 22px; }

@media (max-width: 820px) {
  .hero-art { display: none; }
  .hero-inner { grid-template-columns: 1fr; padding: 48px 20px 54px; }
  .features { grid-template-columns: 1fr; }
}
</style>
