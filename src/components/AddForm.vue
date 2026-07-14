<template>
  <a-form name="addForm" autocomplete="off" layout="vertical" :model="formState" @finish="onFinish">
    <div class="form-grid">
      <a-form-item name="nombreR" label="Nombre de la receta" class="col-span-2"
        :rules="[{ required: true, whitespace: true, message: 'Ingresa un nombre válido' }]">
        <a-input v-model:value="formState.nombreR" placeholder="Ej. Tacos al pastor">
          <template #prefix><ReadOutlined /></template>
        </a-input>
      </a-form-item>

      <a-form-item name="categoria" label="Categoría">
        <a-select v-model:value="formState.categoria" placeholder="Selecciona una categoría" allow-clear>
          <a-select-option v-for="cat in CATEGORIAS" :key="cat" :value="cat">{{ cat }}</a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item name="dificultad" label="Dificultad">
        <a-select v-model:value="formState.dificultad" placeholder="Nivel" allow-clear>
          <a-select-option v-for="d in DIFICULTADES" :key="d" :value="d">{{ d }}</a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item name="tiempoMin" label="Tiempo (minutos)">
        <a-input-number v-model:value="formState.tiempoMin" :min="0" :max="1440" style="width: 100%" placeholder="30" />
      </a-form-item>

      <a-form-item name="porciones" label="Porciones">
        <a-input-number v-model:value="formState.porciones" :min="0" :max="100" style="width: 100%" placeholder="4" />
      </a-form-item>

      <a-form-item name="descripcionR" label="Descripción / preparación" class="col-span-2"
        :rules="[{ required: true, whitespace: true, message: 'Ingresa una descripción' }]">
        <a-textarea v-model:value="formState.descripcionR" placeholder="Explica cómo se prepara…" :rows="4" />
      </a-form-item>

      <a-form-item name="ingredientes" label="Ingredientes" class="col-span-2">
        <a-select v-model:value="formState.ingredientes" mode="tags"
          placeholder="Escribe un ingrediente y presiona Enter" :token-separators="[',']" />
      </a-form-item>

      <a-form-item label="Imagen de la receta" class="col-span-2">
        <div class="upload-row">
          <a-upload :before-upload="beforeUpload" :show-upload-list="false">
            <a-button><UploadOutlined /> Seleccionar imagen</a-button>
          </a-upload>
          <div v-if="preview" class="preview">
            <img :src="preview" alt="Vista previa" />
            <button type="button" class="remove-preview" @click="clearImage">✕</button>
          </div>
          <span v-else class="upload-hint">JPG o PNG, máx. 2 MB (opcional)</span>
        </div>
      </a-form-item>
    </div>

    <a-form-item>
      <button type="submit" class="btn btn-primary" :disabled="databaseStore.loading">
        {{ databaseStore.loading ? 'Publicando…' : 'Publicar receta' }}
      </button>
    </a-form-item>
  </a-form>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useDatabaseStore } from '../stores/database';
import { message } from 'ant-design-vue';
import { ReadOutlined, UploadOutlined } from '@ant-design/icons-vue';
import { CATEGORIAS, DIFICULTADES } from '../constants';

const emit = defineEmits(['created']);
const databaseStore = useDatabaseStore();

const preview = ref('');

const initialState = () => ({
  nombreR: '',
  descripcionR: '',
  ingredientes: [],
  categoria: undefined,
  dificultad: undefined,
  tiempoMin: null,
  porciones: null,
  imageFile: null,
});
const formState = reactive(initialState());

const onFinish = async () => {
  const result = await databaseStore.addNombreRWithImage(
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
    Object.assign(formState, initialState());
    preview.value = '';
    message.success('¡Receta publicada!');
    emit('created');
    return;
  }
  message.error('Ocurrió un error al publicar');
};

// Guarda el archivo y muestra la vista previa; devuelve false para no subirlo automáticamente
const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/');
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isImage) {
    message.error('Solo se permiten imágenes');
    return false;
  }
  if (!isLt2M) {
    message.error('La imagen debe pesar menos de 2 MB');
    return false;
  }
  formState.imageFile = file;
  preview.value = URL.createObjectURL(file);
  return false;
};

const clearImage = () => {
  formState.imageFile = null;
  preview.value = '';
};
</script>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px 18px;
}
.col-span-2 { grid-column: 1 / -1; }

.upload-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.upload-hint { color: var(--text-soft); font-size: .85rem; }
.preview { position: relative; width: 110px; height: 78px; border-radius: var(--radius-sm); overflow: hidden; box-shadow: var(--shadow-sm); }
.preview img { width: 100%; height: 100%; object-fit: cover; }
.remove-preview {
  position: absolute; top: 4px; right: 4px;
  width: 22px; height: 22px; border-radius: 50%;
  border: none; background: rgba(0,0,0,.6); color: #fff; cursor: pointer;
  font-size: .72rem; line-height: 1;
}

@media (max-width: 620px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
