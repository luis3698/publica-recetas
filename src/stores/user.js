// user.js - Store de autenticación y perfil (API REST + SQLite, antes Firebase Auth)
import { defineStore } from 'pinia';
import { apiFetch, setToken, getToken } from '../api';
import router from '../router';
import { useDatabaseStore } from './database';

export const useUserStore = defineStore('userStore', {
    state: () => ({
        userData: null,
        loadingUser: false,
        loadingSession: false,
    }),
    actions: {
        async registerUser(email, password) {
            try {
                this.loadingUser = true;
                const { token, user } = await apiFetch('/auth/register', {
                    method: 'POST',
                    body: { email, password },
                });
                setToken(token);
                this.userData = user;
                router.push('/');
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingUser = false;
            }
        },

        async loginUser(email, password) {
            try {
                this.loadingUser = true;
                const { token, user } = await apiFetch('/auth/login', {
                    method: 'POST',
                    body: { email, password },
                });
                setToken(token);
                this.userData = user;
                router.push('/');
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingUser = false;
            }
        },

        async logoutUser() {
            const databaseStore = useDatabaseStore();
            databaseStore.$reset();
            setToken(null);
            this.userData = null;
            router.push('/login');
        },

        // Actualiza nombre, biografía, género y foto de perfil (opcional)
        async updateUser(displayName, image, { biografia, genero } = {}) {
            try {
                this.loadingUser = true;
                const formData = new FormData();
                formData.append('displayName', displayName || '');
                formData.append('biografia', biografia || '');
                formData.append('genero', genero || '');
                if (image) {
                    formData.append('photo', image.originFileObj || image);
                }

                const { user } = await apiFetch('/users/me', {
                    method: 'PUT',
                    formData,
                });
                this.userData = user;
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingUser = false;
            }
        },

        async deleteUserAccount() {
            try {
                this.loadingUser = true;
                await apiFetch('/users/me', { method: 'DELETE' });
                setToken(null);
                this.userData = null;
                const databaseStore = useDatabaseStore();
                databaseStore.$reset();
                router.push('/login');
            } catch (error) {
                console.error(error);
                return error.code;
            } finally {
                this.loadingUser = false;
            }
        },

        // Restaura la sesión desde el token guardado. Devuelve el usuario o null.
        async currentUser() {
            if (!getToken()) {
                this.userData = null;
                return null;
            }
            if (this.userData) {
                return this.userData;
            }
            try {
                const { user } = await apiFetch('/auth/me');
                this.userData = user;
                return user;
            } catch {
                // Token inválido o expirado
                setToken(null);
                this.userData = null;
                return null;
            }
        },
    },
});
