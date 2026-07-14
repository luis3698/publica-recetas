<template>
  <div class="container page">
    <div class="section-head">
      <div>
        <span class="eyebrow">Tu cocina</span>
        <h1>Mis recetas</h1>
        <p>Gestiona, edita y comparte tus platillos publicados</p>
      </div>
      <button class="btn btn-primary" @click="showForm = !showForm">
        <PlusOutlined v-if="!showForm" /> {{ showForm ? 'Cerrar' : 'Nueva receta' }}
      </button>
    </div>

    <!-- Formulario de creación (colapsable) -->
    <transition name="expand">
      <div v-if="showForm" class="form-panel card">
        <h3>Publicar una nueva receta</h3>
        <add-form @created="onCreated" />
      </div>
    </transition>

    <!-- Listado -->
    <div v-if="databaseStore.loadingDoc" class="recipe-grid">
      <RecipeCardSkeleton v-for="n in 3" :key="n" />
    </div>

    <div v-else-if="userRecipes.length" class="recipe-grid">
      <RecipeCard
        v-for="recipe in userRecipes"
        :key="recipe.id"
        :recipe="recipe"
        variant="owner"
        :loading="databaseStore.loading"
        @edit="(id) => router.push(`/editar/${id}`)"
        @delete="confirmDelete"
        @copy="copiarPortapeles"
      />
    </div>

    <EmptyState v-else icon="🍳" title="Todavía no tienes recetas"
      message="Publica tu primera receta y aparecerá aquí y en la comunidad.">
      <button class="btn btn-primary" @click="showForm = true">Crear mi primera receta</button>
    </EmptyState>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useUserStore } from '../stores/user';
import { useDatabaseStore } from '../stores/database';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import AddForm from '../components/AddForm.vue';
import RecipeCard from '../components/RecipeCard.vue';
import RecipeCardSkeleton from '../components/RecipeCardSkeleton.vue';
import EmptyState from '../components/EmptyState.vue';

const userStore = useUserStore();
const databaseStore = useDatabaseStore();
const router = useRouter();

const showForm = ref(false);

databaseStore.getNombreRs();

const userRecipes = computed(() =>
  databaseStore.documents.filter((doc) => doc.user === userStore.userData?.uid)
);

const onCreated = () => {
  showForm.value = false;
};

const confirmDelete = async (id) => {
  const result = await databaseStore.deleteNombreR(id);
  if (!result) {
    return message.success('Receta eliminada');
  }
  message.error('No se pudo eliminar');
};

const copiarPortapeles = async (recipe) => {
  const url = `${window.location.origin}/receta/${recipe.id}`;
  const texto = `${recipe.name}\n${recipe.descripcionR}\nIngredientes: ${(recipe.ingredientes || []).join(', ')}\n${url}`;

  if (!navigator.clipboard) {
    return message.error('Tu navegador no permite copiar al portapapeles');
  }
  try {
    await navigator.clipboard.writeText(texto);
    message.success('Receta copiada al portapapeles');
  } catch {
    message.error('Ocurrió un error al copiar');
  }
};
</script>

<style scoped>
.form-panel {
  padding: 24px;
  margin-bottom: 28px;
}
.form-panel h3 { margin-bottom: 18px; font-size: 1.3rem; }

.expand-enter-active, .expand-leave-active { transition: all var(--t); overflow: hidden; }
.expand-enter-from, .expand-leave-to { opacity: 0; max-height: 0; margin-bottom: 0; transform: translateY(-8px); }
.expand-enter-to, .expand-leave-from { max-height: 1400px; }
</style>
