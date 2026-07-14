<template>
  <div class="not-found container">
    <div class="nf-emoji">🍽️</div>
    <h1 class="code">404</h1>
    <h2>Página no encontrada</h2>
    <p>Parece que esta receta no existe o fue movida a otra cocina.</p>
    <div class="nf-actions">
      <router-link to="/" class="btn btn-primary">Volver al inicio</router-link>
      <router-link to="/recetas" class="btn btn-ghost">Ver recetas</router-link>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  min-height: calc(100vh - var(--header-h));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 20px;
}
.nf-emoji { font-size: 4rem; margin-bottom: 4px; }
.code { font-size: clamp(4rem, 12vw, 7rem); color: var(--brand-700); margin: 0; line-height: 1; }
:root[data-theme='dark'] .code { color: var(--brand); }
.not-found h2 { font-size: 1.6rem; margin: 8px 0; }
.not-found p { color: var(--text-muted); margin-bottom: 24px; }
.nf-actions { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
</style>
