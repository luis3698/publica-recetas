<template>
  <div class="auth">
    <div class="auth-card card">
      <div class="auth-brand">
        <span class="logo-mark">🍜</span>
        <h1>Crea tu cuenta</h1>
        <p>Únete a la comunidad y empieza a compartir tus recetas.</p>
      </div>

      <a-form name="basicRegister" autocomplete="off" layout="vertical" :model="formState" @finish="onFinish">
        <a-form-item name="email" label="Correo electrónico"
          :rules="[{ required: true, whitespace: true, message: 'Ingresa un email', type: 'email' }]">
          <a-input v-model:value="formState.email" placeholder="ejemplo@correo.com">
            <template #prefix><UserOutlined /></template>
          </a-input>
        </a-form-item>

        <a-form-item name="password" label="Contraseña"
          :rules="[{ required: true, min: 6, whitespace: true, message: 'Mínimo 6 caracteres' }]">
          <a-input-password v-model:value="formState.password" placeholder="Mínimo 6 caracteres">
            <template #prefix><LockOutlined /></template>
          </a-input-password>
        </a-form-item>

        <a-form-item name="confirmPassword" label="Confirmar contraseña" :rules="[{ validator: validatePass }]">
          <a-input-password v-model:value="formState.confirmPassword" placeholder="Repite la contraseña">
            <template #prefix><LockOutlined /></template>
          </a-input-password>
        </a-form-item>

        <button type="submit" class="btn btn-primary btn-block"
          :disabled="userStore.loadingUser || !formState.email || !formState.password || formState.confirmPassword !== formState.password">
          {{ userStore.loadingUser ? 'Creando cuenta…' : 'Crear cuenta' }}
        </button>
      </a-form>

      <div class="auth-social">
        <div class="divider"><span>o regístrate con</span></div>
        <div class="social-buttons">
          <button class="social-btn" @click="social" title="Google"><img :src="GoogleIcon" alt="Google" /></button>
          <button class="social-btn" @click="social" title="Facebook"><img :src="FacebookIcon" alt="Facebook" /></button>
          <button class="social-btn" @click="social" title="Microsoft"><img :src="MicrosoftIcon" alt="Microsoft" /></button>
        </div>
      </div>

      <p class="auth-foot">¿Ya tienes cuenta? <router-link to="/login">Inicia sesión</router-link></p>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue';
import { useUserStore } from '../stores/user';
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import GoogleIcon from '../assets/icons8-logo-de-google.svg';
import FacebookIcon from '../assets/icons8-facebook.svg';
import MicrosoftIcon from '../assets/icons8-microsoft.svg';

const userStore = useUserStore();
const formState = reactive({ email: '', password: '', confirmPassword: '' });

const validatePass = async (_rule, value) => {
  if (value === '') return Promise.reject('Repite la contraseña');
  if (value !== formState.password) return Promise.reject('Las contraseñas no coinciden');
  return Promise.resolve();
};

const onFinish = async () => {
  const respuesta = await userStore.registerUser(formState.email, formState.password);
  if (!respuesta) {
    return message.success('Cuenta creada, ¡bienvenido!');
  }
  switch (respuesta) {
    case 'auth/email-already-in-use':
      message.error('El correo ya está registrado');
      break;
    case 'auth/weak-password':
      message.error('La contraseña debe tener al menos 6 caracteres');
      break;
    default:
      message.error('Hubo un error en el servidor');
      break;
  }
};

const social = () => message.info('El registro social estará disponible pronto');
</script>

<style scoped>
.auth {
  min-height: calc(100vh - var(--header-h));
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background: radial-gradient(700px 400px at 50% 0%, var(--brand-soft) 0%, transparent 60%);
}
.auth-card { width: 100%; max-width: 430px; padding: 36px 32px; box-shadow: var(--shadow-lg); }
.auth-brand { text-align: center; margin-bottom: 26px; }
.auth-brand .logo-mark { font-size: 2.6rem; }
.auth-brand h1 { font-size: 1.7rem; margin: 10px 0 8px; }
.auth-brand p { color: var(--text-muted); font-size: .94rem; margin: 0; }

.auth-social { margin-top: 22px; }
.divider { display: flex; align-items: center; gap: 12px; color: var(--text-soft); font-size: .82rem; margin-bottom: 16px; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
.social-buttons { display: flex; justify-content: center; gap: 14px; }
.social-btn {
  width: 52px; height: 52px; border-radius: 14px;
  border: 1px solid var(--border-strong); background: var(--surface);
  display: flex; align-items: center; justify-content: center; cursor: pointer;
  transition: all var(--t-fast);
}
.social-btn:hover { transform: translateY(-2px); box-shadow: var(--shadow-sm); border-color: var(--brand); }
.social-btn img { width: 26px; height: 26px; }

.auth-foot { text-align: center; margin: 22px 0 0; color: var(--text-muted); font-size: .92rem; }
.auth-foot a { color: var(--brand-700); font-weight: 600; }
:root[data-theme='dark'] .auth-foot a { color: var(--brand); }
</style>
