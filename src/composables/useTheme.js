// useTheme.js - Modo claro/oscuro persistente, compartido por toda la app
import { ref } from 'vue';

const STORAGE_KEY = 'theme';
const stored = localStorage.getItem(STORAGE_KEY);
const prefersDark =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

// Estado global (fuera del composable, así lo comparten todos los componentes)
const theme = ref(stored || (prefersDark ? 'dark' : 'light'));

function apply(value) {
    document.documentElement.setAttribute('data-theme', value);
}

// Aplica el tema guardado apenas se carga el módulo (evita parpadeo)
apply(theme.value);

export function useTheme() {
    function toggleTheme() {
        theme.value = theme.value === 'dark' ? 'light' : 'dark';
        localStorage.setItem(STORAGE_KEY, theme.value);

        // Anima el cambio de color un instante y luego quita la clase
        document.documentElement.classList.add('theme-anim');
        apply(theme.value);
        window.setTimeout(() => {
            document.documentElement.classList.remove('theme-anim');
        }, 320);
    }

    return { theme, toggleTheme };
}
