// api.js - Cliente HTTP para la API REST (backend Express + SQLite)

let token = localStorage.getItem('token') || null;

export function setToken(value) {
    token = value;
    if (value) {
        localStorage.setItem('token', value);
    } else {
        localStorage.removeItem('token');
    }
}

export function getToken() {
    return token;
}

// Llamada genérica a la API. Lanza un Error con .code para que los stores
// puedan devolver códigos de error como hacía Firebase (ej. 'auth/wrong-password')
export async function apiFetch(path, { method = 'GET', body, formData } = {}) {
    const headers = {};
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let payload;
    if (formData) {
        payload = formData;
    } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }

    const res = await fetch(`/api${path}`, { method, headers, body: payload });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const error = new Error(data.error || 'server/internal-error');
        error.code = data.error || 'server/internal-error';
        throw error;
    }

    return data;
}
