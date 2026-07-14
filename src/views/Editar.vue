<template>
  <div class="container page narrow">
    <div class="section-head">
      <div>
        <span class="eyebrow">Editar</span>
        <h1>Editar receta</h1>
      </div>
      <router-link to="/MisRecetas" class="btn btn-ghost btn-sm">← Volver</router-link>
    </div>

    <div class="card form-card">
      <a-form name="editForm" autocomplete="off" layout="vertical" :model="formState" @finish="onFinish">
        <div class="form-grid">
          <a-form-item name="nombreR" label="Nombre de la receta" class="col-span-2"
            :rules="[{ required: true, whitespace: true, message: 'Ingresa un nombre válido' }]">
            <a-input v-model:value="formState.nombreR" placeholder="Nombre de la receta">
              <template #prefix><ReadOutlined /></template>
            </a-input>
          </a-form-item>

          <a-form-item name="categoria" label="Categoría">
            <a-select v-model:value="formState.categoria" placeholder="Categoría" allow-clear>
              <a-select-option v-for="cat in CATEGORIAS" :key="cat" :value="cat">{{ cat }}</a-select-option>
            </a-select>
          </a-form-item>

          <a-form-item name="dificultad" label="Dificultad">
            <a-select v-model:value="formState.dificultad" placeholder="Nivel" allow-clear>
              <a-select-option v-for="d in DIFICULTADES" :key="d" :value="d">{{ d }}</a-select-option>
            </a-select>
          </a-form-item>

          <a-form-item name="tiempoMin" label="Tiempo (minutos)">
            <a-input-number v-model:value="formState.tiempoMin" :min="0" :max="1440" style="width: 100%" />
          </a-form-item>

          <a-form-item name="porciones" label="Porciones">
            <a-input-number v-model:value="formState.porciones" :min="0" :max="100" style="width: 100%" />
          </a-form-item>

          <a-form-item name="descripcionR" label="Descripción / preparación" class="col-span-2">
            <a-textarea v-model:value="formState.descripcionR" placeholder="Explica cómo se prepara…" :rows="4" />
          </a-form-item>

          <a-form-item name="ingredientes" label="Ingredientes" class="col-span-2">
            <a-select v-model:value="formState.ingredientes" mode="tags"
              placeholder="Escribe un ingrediente y presiona Enter" :token-separators="[',']" />
          </a-form-item>

          <a-form-item label="Cambiar imagen (opcional)" class="col-span-2">
            <div class="upload-row">
              <a-upload :before-upload="beforeUpload" :show-upload-list="false">
                <a-button><UploadOutlined /> Nueva imagen</a-button>
              </a-upload>
              <div v-if="preview" class="preview">
                <img :src="preview" alt="Vista previa" />
              </div>
              <span v-else class="upload-hint">Si no eliges una, se conserva la actual</span>
            </div>
          </a-form-item>
        </div>

        <button type="submit" class="btn btn-primary" :disabled="databaseStore.loading">
          {{ databaseStore.loading ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </a-form>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useDatabaseStore } from '../stores/database';
import { message } from 'ant-design-vue';
import { ReadOutlined, UploadOutlined } from '@ant-design/icons-vue';
import { CATEGORIAS, DIFICULTADES } from '../constants';

const route = useRoute();
const router = useRouter();
const databaseStore = useDatabaseStore();

const preview = ref('');
const formState = reactive({
  nombreR: '',
  descripcionR: '',
  ingredientes: [],
  categoria: undefined,
  dificultad: undefined,
  tiempoMin: null,
  porciones: null,
  imageFile: null,
});

const onFinish = async () => {
  const result = await databaseStore.updateNombreRWithImage(
    route.params.id,
    formState.nombreR,
    formState.descripcionR,
    formState.ingredientes,
    formState.imageFile,
    {
      categoria: formState.categoria || '',
      dificultad: formState.dificultad || '',
      tiempoMin: formState.tiempoMin || 0,
      porciones: formState.porciones || 0,
    }
  );

  if (!result) {
    return message.success('Cambios guardados');
  }
  message.error('Ocurrió un error al guardar');
};

const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/');
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isImage) { message.error('Solo se permiten imágenes'); return false; }
  if (!isLt2M) { message.error('La imagen debe pesar menos de 2 MB'); return false; }
  formState.imageFile = file;
  preview.value = URL.createObjectURL(file);
  return false;
};

onMounted(async () => {
  const data = await databaseStore.leerNombreR(route.params.id);
  if (!data || typeof data !== 'object') {
    message.error('No se pudo cargar la receta');
    return router.push('/MisRecetas');
  }
  formState.nombreR = data.name;
  formState.descripcionR = data.descripcionR || '';
  formState.ingredientes = data.ingredientes || [];
  formState.categoria = data.categoria || undefined;
  formState.dificultad = data.dificultad || undefined;
  formState.tiempoMin = data.tiempoMin || null;
  formState.porciones = data.porciones || null;
});
</script>

<style scoped>
.narrow { max-width: 760px; }
.form-card { padding: 26px; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 18px; }
.col-span-2 { grid-column: 1 / -1; }
.upload-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.upload-hint { color: var(--text-soft); font-size: .85rem; }
.preview { width: 110px; height: 78px; border-radius: var(--radius-sm); overflow: hidden; box-shadow: var(--shadow-sm); }
.preview img { width: 100%; height: 100%; object-fit: cover; }

@media (max-width: 620px) { .form-grid { grid-template-columns: 1fr; } }
</style>
