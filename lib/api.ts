import axios from 'axios';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'https://rolahsempirebackend.onrender.com/api';

export const api = axios.create({ baseURL: BASE });

api.interceptors.request.use(config => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('rolahsAdminToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('rolahsAdminToken');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),
  me: () => api.get('/auth/me').then(r => r.data),
};

export const productsApi = {
  getAll: () => api.get('/products/admin/all').then(r => r.data),
  create: (fd: FormData) => api.post('/products', fd).then(r => r.data),
  update: (id: string, fd: FormData) => api.put(`/products/${id}`, fd).then(r => r.data),
  delete: (id: string) => api.delete(`/products/${id}`).then(r => r.data),
};

export const ordersApi = {
  getAll: (status?: string) =>
    api.get('/orders', { params: status ? { status } : {} }).then(r => r.data),
  getOne: (id: string) => api.get(`/orders/${id}`).then(r => r.data),
  update: (id: string, data: any) => api.put(`/orders/${id}`, data).then(r => r.data),
  stats: () => api.get('/orders/stats').then(r => r.data),
  getLogs: (id: string) => api.get(`/orders/${id}/logs`).then(r => r.data),
};

export const STOREFRONT_URL = process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://rolahs-empire-storefront.vercel.app';
export function publicOrderUrl(publicToken?: string) {
  return publicToken ? `${STOREFRONT_URL}/order/${publicToken}` : '';
}

export const locationsApi = {
  getAll: () => api.get('/locations/admin').then(r => r.data),
  create: (data: any) => api.post('/locations', data).then(r => r.data),
  update: (id: string, data: any) => api.put(`/locations/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/locations/${id}`).then(r => r.data),
};

export const settingsApi = {
  getAll: () => api.get('/settings').then(r => r.data),
  update: (fd: FormData) => api.put('/settings', fd).then(r => r.data),
  removeHeroImage: (url: string) =>
    api.delete(`/settings/hero-image?url=${encodeURIComponent(url)}`).then(r => r.data),
};

export function formatPrice(n: number) {
  return '₦' + Number(n || 0).toLocaleString('en-NG', { minimumFractionDigits: 0 });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
}
