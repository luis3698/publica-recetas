// database.js - Store de recetas (API REST + SQLite, antes Firestore)
import { defineStore } from 'pinia';
import { apiFetch } from '../api';
import router from '../router';

export const useDatabaseStore = defineStore('database', {
    state: () => ({
        documents: [],
        loadingDoc: false,
        loading: false,
        pagination: { total: 0, page: 1, limit: 9, totalPages: 1 },
    }),
    actions: {
        // Búsqueda por nombre dentro de las recetas ya cargadas
        searchRecipesInStore(term) {
            const lowerCaseTerm = term.toLowerCase();
            return this.documents.filter((recipe) =>
                recipe.name.toLowerCase().includes(lowerCaseTerm)
            );
        },

        // Estadísticas globales para la portada
        async getStats() {
            try {
                return await apiFetch('/stats');
            } catch {
                return { recetas: 0, likes: 0, usuarios: 0 };
            }
        },

        // Agrega los metadatos opcionales (categoría, tiempo, porciones, dificultad) al FormData
        _appendMeta(formData, meta = {}) {
            if (meta.categoria !== undefined) formData.append('categoria', meta.categoria || '');
            if (meta.dificultad !== undefined) formData.append('dificultad', meta.dificultad || '');
            if (meta.tiempoMin !== undefined) formData.append('tiempoMin', meta.tiempoMin || 0);
            if (meta.porciones !== undefined) formData.append('porciones', meta.porciones || 0);
        },

        // Crear receta (la imagen es opcional)
        async addNombreRWithImage(name, descripcionR, ingredientes, imageFile, meta = {}) {
            this.loading = true;
            try {
                const formData = new FormData();
                formData.append('name', name);
                formData.append('descripcionR', descripcionR || '');
                formData.append('ingredientes', JSON.stringify(ingredientes || []));
                this._appendMeta(formData, meta);
                if (imageFile) {
                    formData.append('image', imageFile);
                }

                const { receta } = await apiFetch('/recetas', { method: 'POST', formData });
                this.documents.push(receta);
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loading = false;
            }
        },

        // Actualizar receta propia (si no se envía imagen se conserva la anterior)
        async updateNombreRWithImage(id, name, descripcionR, ingredientes, imageFile, meta = {}) {
            this.loading = true;
            try {
                const formData = new FormData();
                formData.append('name', name);
                formData.append('descripcionR', descripcionR || '');
                formData.append('ingredientes', JSON.stringify(ingredientes || []));
                this._appendMeta(formData, meta);
                if (imageFile) {
                    formData.append('image', imageFile);
                }

                const { receta } = await apiFetch(`/recetas/${id}`, { method: 'PUT', formData });
                this.documents = this.documents.map((item) =>
                    item.id === id ? receta : item
                );
                router.push('/MisRecetas');
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loading = false;
            }
        },

        // Obtener una receta por id (público)
        async getNombreR(id) {
            try {
                const { receta } = await apiFetch(`/recetas/${id}`);
                return receta;
            } catch (error) {
                console.log(error.code);
                return false;
            }
        },

        // Recetas del usuario autenticado
        async getNombreRs() {
            this.loadingDoc = true;
            try {
                const { recetas } = await apiFetch('/recetas/mias');
                this.documents = recetas;
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingDoc = false;
            }
        },

        // Leer una receta propia para editarla. Devuelve el objeto o un código de error.
        async leerNombreR(id) {
            try {
                const { receta } = await apiFetch(`/recetas/${id}`);
                return receta;
            } catch (error) {
                console.log(error.code);
                return error.code;
            }
        },

        // Eliminar receta propia
        async deleteNombreR(id) {
            try {
                this.loading = true;
                await apiFetch(`/recetas/${id}`, { method: 'DELETE' });
                this.documents = this.documents.filter((item) => item.id !== id);
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loading = false;
            }
        },

        // Recetas de la comunidad con paginación/filtros del servidor.
        // params: { page, limit, q, categoria, orden, user, append }
        async getAllNombreRs(params = {}) {
            this.loadingDoc = true;
            try {
                const qs = new URLSearchParams();
                ['page', 'limit', 'q', 'categoria', 'orden', 'user'].forEach((k) => {
                    if (params[k] !== undefined && params[k] !== '' && params[k] !== null) {
                        qs.set(k, params[k]);
                    }
                });
                const data = await apiFetch(`/recetas?${qs.toString()}`);
                // append: agrega a la lista (para "Cargar más"); si no, la reemplaza
                this.documents = params.append ? [...this.documents, ...data.recetas] : data.recetas;
                this.pagination = {
                    total: data.total,
                    page: data.page,
                    limit: data.limit,
                    totalPages: data.totalPages,
                };
                return data;
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingDoc = false;
            }
        },

        // Recetas públicas de un usuario (para su perfil público)
        async getUserRecetas(userId) {
            return this.getAllNombreRs({ user: userId, limit: 50 });
        },

        // Recetas a las que el usuario dio me gusta
        async getLikedNombreRs() {
            this.loadingDoc = true;
            try {
                const { recetas } = await apiFetch('/recetas/megusta');
                this.documents = recetas;
            } catch (error) {
                console.log(error.code);
                return error.code;
            } finally {
                this.loadingDoc = false;
            }
        },

        // Perfil público de un usuario (autor de una receta)
        async getUserById(userId) {
            const { user } = await apiFetch(`/users/${userId}`);
            return user;
        },

        // Alternar me gusta. Devuelve { likes, liked } o un código de error.
        async toggleLike(id) {
            try {
                const { likes, liked } = await apiFetch(`/recetas/${id}/like`, { method: 'POST' });
                this.documents = this.documents.map((item) =>
                    item.id === id ? { ...item, likes } : item
                );
                return { likes, liked };
            } catch (error) {
                console.error('Error al manejar el me gusta:', error);
                return error.code;
            }
        },

        // Agregar comentario. Devuelve el comentario creado o un código de error.
        async addComment(id, texto) {
            try {
                const { comentario } = await apiFetch(`/recetas/${id}/comentarios`, {
                    method: 'POST',
                    body: { texto },
                });
                this.documents = this.documents.map((item) =>
                    item.id === id
                        ? { ...item, comentarios: [...(item.comentarios || []), comentario] }
                        : item
                );
                return comentario;
            } catch (error) {
                console.error('Error al agregar el comentario:', error);
                return error.code;
            }
        },

        // Editar un comentario propio. Devuelve el comentario actualizado o un código de error.
        async editComment(recetaId, commentId, texto) {
            try {
                const { comentario } = await apiFetch(
                    `/recetas/${recetaId}/comentarios/${commentId}`,
                    { method: 'PUT', body: { texto } }
                );
                return comentario;
            } catch (error) {
                console.error('Error al editar el comentario:', error);
                return error.code;
            }
        },

        // Eliminar un comentario. Devuelve true o un código de error.
        async deleteComment(recetaId, commentId) {
            try {
                await apiFetch(`/recetas/${recetaId}/comentarios/${commentId}`, { method: 'DELETE' });
                return true;
            } catch (error) {
                console.error('Error al eliminar el comentario:', error);
                return error.code;
            }
        },
    },
});
