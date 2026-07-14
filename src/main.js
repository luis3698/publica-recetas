import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { createPinia } from 'pinia';
import 'ant-design-vue/dist/antd.css';
import './assets/styles/main.css';
import './composables/useTheme'; // aplica el tema guardado antes de montar
import { useUserStore } from './stores/user';

const app = createApp(App);
const pinia = createPinia();

app.use(router).use(pinia);

// Restaura la sesión si hay un token guardado en localStorage
const userStore = useUserStore();
userStore.currentUser();

app.mount('#app');
