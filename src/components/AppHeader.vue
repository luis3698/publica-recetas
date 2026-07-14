<template>
  <header class="site-header">
    <div class="container header-inner">
      <!-- Logo -->
      <router-link to="/" class="logo" @click="closeMobile">
        <span class="logo-mark">🍜</span>
        <span class="logo-text">Publica<strong>Recetas</strong></span>
      </router-link>

      <!-- Navegación principal (escritorio) -->
      <nav class="nav-desktop">
        <router-link v-for="link in navLinks" :key="link.to" :to="link.to" class="nav-link">
          {{ link.label }}
        </router-link>
      </nav>

      <!-- Acciones -->
      <div class="header-actions">
        <button class="icon-btn theme-toggle" @click="toggleTheme" :title="theme === 'dark' ? 'Modo claro' : 'Modo oscuro'" aria-label="Cambiar tema">
          <BulbOutlined v-if="theme === 'dark'" />
          <BulbFilled v-else />
        </button>

        <!-- Invitado -->
        <template v-if="!userStore.userData">
          <router-link to="/login" class="btn btn-ghost btn-sm hide-mobile">Entrar</router-link>
          <router-link to="/register" class="btn btn-primary btn-sm hide-mobile">Crear cuenta</router-link>
        </template>

        <!-- Autenticado -->
        <template v-else>
          <router-link to="/MisRecetas" class="btn btn-primary btn-sm hide-mobile">
            <PlusOutlined /> Crear receta
          </router-link>

          <div class="user-menu">
            <button class="user-trigger" @click="menuOpen = !menuOpen" aria-label="Menú de usuario">
              <img :src="userStore.userData.photoUrl || defaultAvatar" alt="Avatar" class="avatar" />
              <span class="user-name hide-mobile">{{ userStore.userData.displayName }}</span>
              <DownOutlined class="hide-mobile chevron" :class="{ open: menuOpen }" />
            </button>

            <transition name="pop">
              <div v-if="menuOpen" class="dropdown card">
                <router-link to="/perfil" class="dropdown-item" @click="menuOpen = false">👤 Perfil</router-link>
                <router-link to="/MisRecetas" class="dropdown-item" @click="menuOpen = false">🍽️ Mis recetas</router-link>
                <router-link to="/megusta" class="dropdown-item" @click="menuOpen = false">❤️ Me gusta</router-link>
                <div class="dropdown-sep"></div>
                <button class="dropdown-item danger" @click="logout">
                  <LogoutOutlined /> Cerrar sesión
                </button>
              </div>
            </transition>
          </div>
        </template>

        <!-- Hamburguesa (móvil) -->
        <button class="icon-btn menu-toggle" @click="mobileOpen = !mobileOpen" aria-label="Menú">
          <CloseOutlined v-if="mobileOpen" />
          <MenuOutlined v-else />
        </button>
      </div>
    </div>

    <!-- Panel móvil -->
    <transition name="slide">
      <nav v-if="mobileOpen" class="nav-mobile">
        <router-link v-for="link in navLinks" :key="link.to" :to="link.to" class="mobile-link" @click="closeMobile">
          {{ link.label }}
        </router-link>
        <div class="mobile-sep"></div>
        <template v-if="!userStore.userData">
          <router-link to="/login" class="btn btn-ghost btn-block" @click="closeMobile">Entrar</router-link>
          <router-link to="/register" class="btn btn-primary btn-block" @click="closeMobile">Crear cuenta</router-link>
        </template>
        <template v-else>
          <router-link to="/perfil" class="mobile-link" @click="closeMobile">👤 Perfil</router-link>
          <router-link to="/MisRecetas" class="mobile-link" @click="closeMobile">🍽️ Mis recetas</router-link>
          <router-link to="/megusta" class="mobile-link" @click="closeMobile">❤️ Me gusta</router-link>
          <button class="btn btn-danger btn-block" @click="logout">Cerrar sesión</button>
        </template>
      </nav>
    </transition>

    <!-- Fondo para cerrar el dropdown -->
    <div v-if="menuOpen" class="backdrop" @click="menuOpen = false"></div>
  </header>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user';
import { useTheme } from '../composables/useTheme';
import defaultAvatar from '../assets/perfil.png';
import {
  BulbOutlined, BulbFilled, PlusOutlined, DownOutlined,
  LogoutOutlined, MenuOutlined, CloseOutlined,
} from '@ant-design/icons-vue';

const userStore = useUserStore();
const { theme, toggleTheme } = useTheme();
const route = useRoute();

const menuOpen = ref(false);
const mobileOpen = ref(false);

const navLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/recetas', label: 'Recetas' },
  { to: '/sobrenosotros', label: 'Nosotros' },
  { to: '/blog', label: 'Blog' },
];

const closeMobile = () => { mobileOpen.value = false; };

const logout = () => {
  menuOpen.value = false;
  mobileOpen.value = false;
  userStore.logoutUser();
};

// Cierra los menús al navegar
watch(() => route.fullPath, () => {
  menuOpen.value = false;
  mobileOpen.value = false;
});
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: color-mix(in srgb, var(--surface) 86%, transparent);
  backdrop-filter: saturate(160%) blur(12px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  height: var(--header-h);
  display: flex;
  align-items: center;
  gap: 18px;
}

/* Logo */
.logo { display: flex; align-items: center; gap: 9px; font-family: var(--font-display); font-size: 1.28rem; }
.logo-mark { font-size: 1.5rem; }
.logo-text { color: var(--text); font-weight: 600; }
.logo-text strong { color: var(--brand-700); font-weight: 700; }
:root[data-theme='dark'] .logo-text strong { color: var(--brand); }

/* Nav escritorio */
.nav-desktop { display: flex; gap: 4px; margin-right: auto; margin-left: 10px; }
.nav-link {
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  color: var(--text-muted);
  font-weight: 500;
  font-size: .94rem;
  transition: all var(--t-fast);
}
.nav-link:hover { color: var(--text); background: var(--surface-2); }
.nav-link.router-link-active { color: var(--brand-700); background: var(--brand-soft); font-weight: 600; }
:root[data-theme='dark'] .nav-link.router-link-active { color: var(--brand); }

.header-actions { display: flex; align-items: center; gap: 10px; }
.theme-toggle { color: var(--brand-700); }
:root[data-theme='dark'] .theme-toggle { color: var(--brand); }

/* Menú de usuario */
.user-menu { position: relative; }
.user-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 5px 8px 5px 5px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-pill);
  background: var(--surface);
  cursor: pointer;
  color: var(--text);
  transition: all var(--t-fast);
}
.user-trigger:hover { background: var(--surface-hover); }
.avatar { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; background: var(--surface-2); }
.user-name { font-weight: 600; font-size: .9rem; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chevron { font-size: .7rem; color: var(--text-soft); transition: transform var(--t-fast); }
.chevron.open { transform: rotate(180deg); }

.dropdown {
  position: absolute;
  right: 0; top: calc(100% + 10px);
  min-width: 208px;
  padding: 8px;
  box-shadow: var(--shadow-lg);
  z-index: 120;
}
.dropdown-item {
  display: flex; align-items: center; gap: 9px;
  width: 100%;
  padding: 10px 12px;
  border: none; background: none;
  border-radius: var(--radius-sm);
  color: var(--text); font: 500 .92rem var(--font-sans);
  cursor: pointer; text-align: left;
  transition: background var(--t-fast);
}
.dropdown-item:hover { background: var(--surface-2); }
.dropdown-item.danger { color: var(--danger); }
.dropdown-item.danger:hover { background: var(--danger-soft); }
.dropdown-sep { height: 1px; background: var(--border); margin: 6px 4px; }

.backdrop { position: fixed; inset: 0; z-index: 90; }

/* Móvil */
.menu-toggle { display: none; }
.nav-mobile {
  display: none;
  flex-direction: column;
  gap: 8px;
  padding: 16px 20px 22px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.mobile-link {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  color: var(--text);
  font-weight: 500;
}
.mobile-link:hover, .mobile-link.router-link-active { background: var(--surface-2); }
.mobile-sep { height: 1px; background: var(--border); margin: 6px 0; }

/* Transiciones */
.pop-enter-active, .pop-leave-active { transition: opacity var(--t-fast), transform var(--t-fast); }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(-6px) scale(.98); }
.slide-enter-active, .slide-leave-active { transition: opacity var(--t), transform var(--t); }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(-8px); }

@media (max-width: 860px) {
  .nav-desktop { display: none; }
  .menu-toggle { display: inline-flex; }
  .nav-mobile { display: flex; }
  .hide-mobile { display: none !important; }
  .header-inner { gap: 10px; }
  .nav-desktop { margin-left: 0; }
}
</style>
