import { apiClient } from './apiClient';

// Módulo Inventory de la API. Ver: `inventario.ver`; alta: `inventario.crear`; el resto: `inventario.editar`.
export const stockApi = {
  search: (query) => apiClient.get('/stock', { query }),
  alerts: (query) => apiClient.get('/stock/alerts', { query }),
};

export const lotsApi = {
  search: (query) => apiClient.get('/lots', { query }),
  update: (id, input) => apiClient.put(`/lots/${id}`, input),
};

export const movementsApi = {
  search: (query) => apiClient.get('/stock-movements', { query }),
  create: (input) => apiClient.post('/stock-movements', input),
  reverse: (id, input) => apiClient.post(`/stock-movements/${id}/reverse`, input),
};

export const transfersApi = {
  search: (query) => apiClient.get('/transfers', { query }),
  get: (id) => apiClient.get(`/transfers/${id}`),
  create: (input) => apiClient.post('/transfers', input),
  receive: (id, input) => apiClient.post(`/transfers/${id}/receive`, input),
};

export const countsApi = {
  search: (query) => apiClient.get('/stock-counts', { query }),
  get: (id) => apiClient.get(`/stock-counts/${id}`),
  open: (input) => apiClient.post('/stock-counts', input),
  capture: (id, input) => apiClient.put(`/stock-counts/${id}/lines`, input),
  apply: (id, input) => apiClient.post(`/stock-counts/${id}/apply`, input),
  cancel: (id, input) => apiClient.post(`/stock-counts/${id}/cancel`, input),
};

export const purchasesApi = {
  search: (query) => apiClient.get('/purchases', { query }),
  get: (id) => apiClient.get(`/purchases/${id}`),
  create: (input) => apiClient.post('/purchases', input),
  update: (id, input) => apiClient.put(`/purchases/${id}`, input),
  receive: (id, input) => apiClient.post(`/purchases/${id}/receive`, input),
  cancel: (id, input) => apiClient.post(`/purchases/${id}/cancel`, input),
};

/** Llave para que repetir un envío no mueva dos veces la existencia. `randomUUID` exige https o localhost. */
export const newIdempotencyKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
