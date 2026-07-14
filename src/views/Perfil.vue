<template>
  <div class="container page">
    <!-- Cabecera de perfil -->
    <section class="profile-hero card">
      <div class="avatar-wrap">
        <img :src="userStore.userData.photoUrl || defaultAvatar" alt="Foto de perfil" class="profile-avatar" />
      </div>
      <div class="profile-info">
        <h1>{{ userStore.userData.displayName || 'Sin nombre' }}</h1>
        <p v-if="userStore.userData.biografia" class="bio">{{ userStore.userData.biografia }}</p>
        <p v-else class="bio text-muted">Aún no has escrito una biografía.</p>
        <div class="profile-tags">
          <span class="chip">✉️ {{ userStore.userData.email }}</span>
          <span v-if="userStore.userData.genero" class="chip">{{ generoLabel }}</span>
        </div>
      </div>
      <div class="profile-stats">
        <div class="stat"><strong>{{ stats.recetasCount }}</strong><span>recetas</span></div>
        <div class="stat"><strong>{{ stats.likesRecibidos }}</strong><span>me gusta</span></div>
      </div>
    </section>

    <div class="profile-toolbar">
      <button class="btn btn-ghost btn-sm" @click="showForm = !showForm">
        <EditOutlined /> {{ showForm ? 'Cerrar edición' : 'Editar perfil' }}
      </button>
    </div>

    <!-- Formulario de edición -->
    <transition name="expand">
      <div v-if="showForm" class="card form-card">
        <a-form class="profile-form" name="basicPerfil" autocomplete="off" layout="vertical"
          :model="userStore.userData" @finish="onFinish">
          <a-form-item label="Foto de perfil">
            <div class="upload-row">
              <a-upload :before-upload="beforeUpload" :show-upload-list="false">
                <a-button><UploadOutlined /> Cambiar foto</a-button>
              </a-upload>
              <img :src="preview || userStore.userData.photoUrl || defaultAvatar" alt="Vista previa" class="preview-avatar" />
            </div>
          </a-form-item>

          <a-form-item name="email" label="Correo electrónico">
            <a-input disabled :value="userStore.userData.email">
              <template #prefix>@</template>
            </a-input>
          </a-form-item>

          <a-form-item name="displayName" label="Nombre"
            :rules="[{ required: true, whitespace: true, message: 'Ingresa un nombre válido' }]">
            <a-input v-model:value="userStore.userData.displayName" placeholder="Tu nombre">
              <template #prefix><UserOutlined /></template>
            </a-input>
          </a-form-item>

          <a-form-item name="biografia" label="Biografía">
            <a-textarea v-model:value="userStore.userData.biografia" placeholder="Cuéntanos sobre ti…" :rows="3" />
          </a-form-item>

          <a-form-item name="genero" label="Género">
            <a-select v-model:value="userStore.userData.genero" placeholder="Selecciona una opción" allow-clear>
              <a-select-option value="masculino">Masculino</a-select-option>
              <a-select-option value="femenino">Femenino</a-select-option>
              <a-select-option value="otro">Otro</a-select-option>
            </a-select>
          </a-form-item>

          <div class="form-buttons">
            <button type="submit" class="btn btn-primary" :disabled="userStore.loadingUser">
              {{ userStore.loadingUser ? 'Guardando…' : 'Guardar cambios' }}
            </button>
            <button type="button" class="btn btn-danger" @click="modalVisible = true">Eliminar cuenta</button>
          </div>
        </a-form>

        <a-modal v-model:visible="modalVisible" title="Eliminar cuenta" @ok="deleteAccount" @cancel="modalVisible = false"
          ok-text="Sí, eliminar" cancel-text="Cancelar">
          ¿Estás seguro de que quieres eliminar tu cuenta? Se borrarán todas tus recetas, likes y comentarios. Esta acción no se puede deshacer.
        </a-modal>
      </div>
    </transition>

    <!-- Recetas del usuario -->
    <section class="my-recipes">
      <div class="section-head">
        <h2>Mis publicaciones</h2>
        <router-link to="/MisRecetas" class="btn btn-ghost btn-sm">Gestionar →</router-link>
      </div>

      <div v-if="databaseStore.loadingDoc" class="recipe-grid">
        <RecipeCardSkeleton v-for="n in 3" :key="n" />
      </div>
      <div v-else-if="misRecetas.length" class="recipe-grid">
        <RecipeCard v-for="r in misRecetas" :key="r.id" :recipe="r" @toggle-like="handleLike" />
      </div>
      <EmptyState v-else icon="🍽️" title="Sin recetas todavía"
        message="Publica tu primera receta para verla aquí.">
        <router-link to="/MisRecetas" class="btn btn-primary">Crear receta</router-link>
      </EmptyState>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useUserStore } from '../stores/user';
import { useDatabaseStore } from '../stores/database';
import { UserOutlined, UploadOutlined, EditOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import defaultAvatar from '../assets/perfil.png';
import RecipeCard from '../components/RecipeCard.vue';
import RecipeCardSkeleton from '../components/RecipeCardSkeleton.vue';
import EmptyState from '../components/EmptyState.vue';

const userStore = useUserStore();
const databaseStore = useDatabaseStore();

const showForm = ref(false);
const modalVisible = ref(false);
const preview = ref('');
const imageFile = ref(null);
const stats = reactive({ recetasCount: 0, likesRecibidos: 0 });

const generoLabel = computed(() => {
  const map = { masculino: '👨 Masculino', femenino: '👩 Femenino', otro: '🧑 Otro' };
  return map[userStore.userData.genero] || userStore.userData.genero;
});

const misRecetas = computed(() =>
  databaseStore.documents.filter((r) => r.user === userStore.userData?.uid)
);

onMounted(async () => {
  databaseStore.getNombreRs();
  try {
    const perfil = await databaseStore.getUserById(userStore.userData.uid);
    if (perfil?.stats) Object.assign(stats, perfil.stats);
  } catch { /* sin stats */ }
});

const beforeUpload = (file) => {
  const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isJpgOrPng) { message.error('Solo JPG o PNG'); return false; }
  if (!isLt2M) { message.error('Máximo 2 MB'); return false; }
  imageFile.value = file;
  preview.value = URL.createObjectURL(file);
  return false;
};

const onFinish = async () => {
  const result = await userStore.updateUser(userStore.userData.displayName, imageFile.value, {
    biografia: userStore.userData.biografia,
    genero: userStore.userData.genero,
  });
  if (!result) {
    imageFile.value = null;
    preview.value = '';
    return message.success('Perfil actualizado');
  }
  message.error('Ocurrió un error');
};

const deleteAccount = async () => {
  modalVisible.value = false;
  const result = await userStore.deleteUserAccount();
  if (!result) {
    message.success('Tu cuenta ha sido eliminada');
  } else {
    message.error('Error al eliminar la cuenta');
  }
};

const handleLike = async (id) => {
  await databaseStore.toggleLike(id);
};
</script>

<style scoped>
.profile-hero {
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 28px;
  margin-bottom: 20px;
}
.avatar-wrap { flex-shrink: 0; }
.profile-avatar {
  width: 108px; height: 108px; border-radius: 50%; object-fit: cover;
  border: 4px solid var(--surface); box-shadow: var(--shadow-md);
  background: var(--surface-2);
}
.profile-info { flex: 1; min-width: 0; }
.profile-info h1 { font-size: 1.9rem; margin-bottom: 6px; }
.bio { margin: 0 0 12px; color: var(--text-muted); max-width: 60ch; }
.profile-tags { display: flex; flex-wrap: wrap; gap: 8px; }

.profile-stats { display: flex; gap: 20px; }
.stat { text-align: center; padding: 10px 18px; background: var(--surface-2); border-radius: var(--radius); }
.stat strong { display: block; font-family: var(--font-display); font-size: 1.7rem; color: var(--brand-700); }
:root[data-theme='dark'] .stat strong { color: var(--brand); }
.stat span { font-size: .78rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: .06em; }

.profile-toolbar { margin-bottom: 16px; }
.form-card { padding: 26px; margin-bottom: 30px; max-width: 620px; }
.upload-row { display: flex; align-items: center; gap: 16px; }
.preview-avatar { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; box-shadow: var(--shadow-sm); }
.form-buttons { display: flex; flex-wrap: wrap; gap: 12px; }

.my-recipes { margin-top: 10px; }
.my-recipes .section-head { margin-bottom: 20px; }
.my-recipes h2 { font-size: 1.5rem; }

.expand-enter-active, .expand-leave-active { transition: all var(--t); overflow: hidden; }
.expand-enter-from, .expand-leave-to { opacity: 0; max-height: 0; margin-bottom: 0; }
.expand-enter-to, .expand-leave-from { max-height: 1200px; }

@media (max-width: 720px) {
  .profile-hero { flex-direction: column; text-align: center; }
  .profile-tags { justify-content: center; }
}
</style>
