<template>
  <div class="app-shell">
    <AppHeader />

    <main class="app-main">
      <div v-if="userStore.loadingSession" class="app-loader">
        <div class="spinner"></div>
        <p>Cargando…</p>
      </div>
      <router-view v-else v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <Footer />
  </div>
</template>

<script setup>
import AppHeader from './components/AppHeader.vue';
import Footer from './components/Footer.vue';
import { useUserStore } from './stores/user';

const userStore = useUserStore();
</script>

<style>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.app-main { flex: 1; }

.app-loader {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: var(--text-muted);
}
.spinner {
  width: 42px; height: 42px;
  border: 3px solid var(--border-strong);
  border-top-color: var(--brand);
  border-radius: 50%;
  animation: spin .8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.fade-enter-active, .fade-leave-active { transition: opacity .18s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
