<template>
  <div class="container page">
    <div class="section-head">
      <div>
        <span class="eyebrow">Favoritas</span>
        <h1>Mis me gusta ❤️</h1>
        <p>Las recetas de la comunidad que marcaste como favoritas</p>
      </div>
    </div>

    <div v-if="databaseStore.loadingDoc" class="recipe-grid">
      <RecipeCardSkeleton v-for="n in 3" :key="n" />
    </div>

    <div v-else-if="likedRecipes.length" class="recipe-grid">
      <RecipeCard
        v-for="recipe in likedRecipes"
        :key="recipe.id"
        :recipe="recipe"
        @toggle-like="quitarLike"
      />
    </div>

    <EmptyState v-else icon="💔" title="Aún no tienes favoritas"
      message="Explora la comunidad y da me gusta a las recetas que te inspiren.">
      <router-link to="/recetas" class="btn btn-primary">Explorar recetas</router-link>
    </EmptyState>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useDatabaseStore } from '../stores/database';
import { useUserStore } from '../stores/user';
import { message } from 'ant-design-vue';
import RecipeCard from '../components/RecipeCard.vue';
import RecipeCardSkeleton from '../components/RecipeCardSkeleton.vue';
import EmptyState from '../components/EmptyState.vue';

const databaseStore = useDatabaseStore();
const userStore = useUserStore();

databaseStore.getLikedNombreRs();

// Al quitar un me gusta la receta desaparece de la lista
const likedRecipes = computed(() =>
  databaseStore.documents.filter(
    (recipe) => userStore.userData && (recipe.likes || []).includes(userStore.userData.uid)
  )
);

const quitarLike = async (id) => {
  const result = await databaseStore.toggleLike(id);
  if (result && result.likes) {
    message.success('Se quitó de tus me gusta');
  }
};
</script>
