<template>
  <div class="container page">
    <div class="section-head">
      <div>
        <span class="eyebrow">Explora</span>
        <h1>Recetas de la comunidad</h1>
        <p>{{ databaseStore.pagination.total }} receta{{ databaseStore.pagination.total === 1 ? '' : 's' }} para inspirarte</p>
      </div>
    </div>

    <!-- Barra de filtros -->
    <div class="toolbar card">
      <div class="search-box">
        <SearchOutlined class="search-icon" />
        <input v-model="searchTerm" type="search" placeholder="Buscar por nombre o ingrediente…" />
      </div>

      <div class="filter-group">
        <div class="chips-scroll">
          <button class="chip-btn" :class="{ active: categoria === '' }" @click="setCategoria('')">Todas</button>
          <button
            v-for="cat in CATEGORIAS"
            :key="cat"
            class="chip-btn"
            :class="{ active: categoria === cat }"
            @click="setCategoria(categoria === cat ? '' : cat)"
          >{{ cat }}</button>
        </div>

        <select v-model="orden" class="order-select">
          <option v-for="o in ORDENES" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </div>
    </div>

    <!-- Resultados -->
    <div v-if="databaseStore.loadingDoc && databaseStore.documents.length === 0" class="recipe-grid">
      <RecipeCardSkeleton v-for="n in 6" :key="n" />
    </div>

    <template v-else-if="databaseStore.documents.length">
      <div class="recipe-grid">
        <RecipeCard
          v-for="recipe in databaseStore.documents"
          :key="recipe.id"
          :recipe="recipe"
          @toggle-like="handleLike"
        />
      </div>

      <div v-if="databaseStore.pagination.page < databaseStore.pagination.totalPages" class="load-more">
        <button class="btn btn-ghost" :disabled="databaseStore.loadingDoc" @click="loadMore">
          {{ databaseStore.loadingDoc ? 'Cargando…' : 'Cargar más recetas' }}
        </button>
      </div>
    </template>

    <EmptyState
      v-else
      icon="🔍"
      title="No encontramos recetas"
      :message="searchTerm || categoria ? 'Prueba con otro término o categoría.' : 'Todavía no hay recetas publicadas.'"
    >
      <button v-if="searchTerm || categoria" class="btn btn-ghost" @click="resetFilters">Limpiar filtros</button>
    </EmptyState>
  </div>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue';
import { useDatabaseStore } from '../stores/database';
import { useUserStore } from '../stores/user';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import RecipeCard from '../components/RecipeCard.vue';
import RecipeCardSkeleton from '../components/RecipeCardSkeleton.vue';
import EmptyState from '../components/EmptyState.vue';
import { CATEGORIAS, ORDENES } from '../constants';

const databaseStore = useDatabaseStore();
const userStore = useUserStore();
const router = useRouter();

const searchTerm = ref('');
const categoria = ref('');
const orden = ref('recientes');
const page = ref(1);
const LIMIT = 9;

// Trae una página (append=false reinicia la lista; true agrega para "Cargar más")
const fetchRecetas = (append = false) => {
  databaseStore.getAllNombreRs({
    page: page.value,
    limit: LIMIT,
    q: searchTerm.value.trim(),
    categoria: categoria.value,
    orden: orden.value,
    append,
  });
};

// Al cambiar filtros/orden se vuelve a la página 1
const reload = () => {
  page.value = 1;
  fetchRecetas(false);
};

const setCategoria = (value) => {
  categoria.value = value;
  reload();
};

const loadMore = () => {
  page.value += 1;
  fetchRecetas(true);
};

const resetFilters = () => {
  searchTerm.value = '';
  categoria.value = '';
  reload();
};

// Búsqueda con "debounce" para no consultar en cada tecla
let debounce;
watch(searchTerm, () => {
  clearTimeout(debounce);
  debounce = setTimeout(reload, 350);
});
watch(orden, reload);
onBeforeUnmount(() => clearTimeout(debounce));

fetchRecetas(false);

const handleLike = async (id) => {
  if (!userStore.userData) {
    message.info('Inicia sesión para dar me gusta');
    return router.push('/login');
  }
  await databaseStore.toggleLike(id);
};
</script>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  margin-bottom: 26px;
}
.search-box {
  position: relative;
  flex: 1;
  min-width: 220px;
}
.search-icon {
  position: absolute;
  left: 14px; top: 50%;
  transform: translateY(-50%);
  color: var(--text-soft);
}
.search-box input {
  width: 100%;
  padding: 11px 14px 11px 40px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  color: var(--text);
  font-size: .94rem;
  outline: none;
  transition: box-shadow var(--t-fast), border-color var(--t-fast);
}
.search-box input:focus { border-color: var(--brand); box-shadow: var(--ring); }

.filter-group { display: flex; align-items: center; gap: 12px; flex: 2; min-width: 260px; }
.chips-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 2px;
  flex: 1;
  scrollbar-width: thin;
}
.chip-btn {
  flex-shrink: 0;
  padding: 7px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-muted);
  font-size: .85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--t-fast);
}
.chip-btn:hover { color: var(--text); border-color: var(--brand); }
.chip-btn.active {
  background: linear-gradient(135deg, var(--brand) 0%, var(--brand-600) 100%);
  color: var(--on-brand);
  border-color: transparent;
  font-weight: 600;
}
.order-select {
  flex-shrink: 0;
  padding: 9px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: .88rem;
  cursor: pointer;
}

.load-more { display: flex; justify-content: center; margin-top: 30px; }

@media (max-width: 640px) {
  .filter-group { flex-direction: column; align-items: stretch; }
  .order-select { width: 100%; }
}
</style>
