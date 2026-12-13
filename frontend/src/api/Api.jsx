import axios from 'axios';

export const api = axios.create({
    baseURL: '/api/',
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        if (status === 403 || status === 404 || status >= 500) {
            const codigo = status >= 500 ? 500 : status;
            window.dispatchEvent(new CustomEvent('error-http', { detail: codigo }));
        }

        return Promise.reject(error);
    }
);