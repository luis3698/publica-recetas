<template>
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="logo">
          <span class="logo-mark">🍜</span>
          <span class="logo-text">Publica<strong>Recetas</strong></span>
        </div>
        <p>
          Descubre, crea y comparte recetas con una comunidad que ama cocinar.
          Publica tus platillos, guarda tus favoritos y déjate inspirar.
        </p>
      </div>

      <div class="footer-col">
        <h6>Explora</h6>
        <router-link to="/recetas">Recetas</router-link>
        <router-link to="/blog">Blog</router-link>
        <router-link to="/sobrenosotros">Sobre nosotros</router-link>
      </div>

      <div class="footer-col">
        <h6>Tu cuenta</h6>
        <router-link to="/MisRecetas">Mis recetas</router-link>
        <router-link to="/megusta">Me gusta</router-link>
        <router-link to="/perfil">Perfil</router-link>
      </div>
    </div>

    <div class="container footer-bottom">
      <span>© {{ year }} Publica Recetas · Proyecto personal</span>
      <span>Hecho con Vue 3 + Express + SQLite</span>
    </div>
  </footer>
</template>

<script setup>
const year = new Date().getFullYear();
</script>

<style scoped>
.site-footer {
  background: var(--ink);
  color: #b9bccb;
  padding: 52px 0 24px;
  margin-top: 40px;
}
.footer-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 32px;
}
.logo { display: flex; align-items: center; gap: 9px; font-family: var(--font-display); font-size: 1.3rem; margin-bottom: 12px; }
.logo-mark { font-size: 1.5rem; }
.logo-text { color: #fff; font-weight: 600; }
.logo-text strong { color: var(--brand); }
.footer-brand p { max-width: 380px; font-size: .92rem; line-height: 1.7; color: #9498a8; }

.footer-col { display: flex; flex-direction: column; gap: 10px; }
.footer-col h6 {
  color: #fff; font-family: var(--font-sans);
  font-size: .78rem; letter-spacing: .12em; text-transform: uppercase;
  margin: 4px 0 6px;
}
.footer-col a { color: #9498a8; font-size: .92rem; transition: color var(--t-fast); }
.footer-col a:hover { color: var(--brand); }

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  margin-top: 36px;
  padding-top: 20px;
  border-top: 1px solid rgba(255,255,255,.09);
  font-size: .84rem;
  color: #767b8c;
}

@media (max-width: 720px) {
  .footer-grid { grid-template-columns: 1fr 1fr; }
  .footer-brand { grid-column: 1 / -1; }
}
</style>
